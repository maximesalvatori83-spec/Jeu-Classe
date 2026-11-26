"use client";
// Écran d'accueil : la ville 3D + interface (raccourcis, fiche bâtiment, réglages, transitions).
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { BUILDINGS, MAIN_BUILDINGS } from "@/lib/city/buildings";
import { fetchProperties, formatPrice, mergeProperties } from "@/lib/city/realEstate";
import { cityStore, detectQuality, useCity, type Quality } from "@/lib/city/store";
import { DISTRICT_LABEL, STATUS_LABEL, type CityBuilding } from "@/lib/city/types";
import { supabaseBrowser } from "@/lib/supabase/client";

import { ScreenLabels } from "./ScreenLabels";

const CityCanvas = dynamic(() => import("./CityCanvas"), { ssr: false });

const ICON: Record<string, string> = { casino: "🎰", bank: "🏦", sportsbook: "🏟️", cardshop: "🃏" };

function hasWebGL() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

export default function CityExperience({ username }: { username?: string | null }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const [list, setList] = useState<CityBuilding[]>(BUILDINGS);
  const [hint, setHint] = useState(true);
  const ready = useCity(s => s.ready);
  const entering = useCity(s => s.entering);
  const selected = useCity(s => s.selected);
  const realEstate = useCity(s => s.realEstate);
  const quality = useCity(s => s.quality);
  const auto = useCity(s => s.autoQuality);

  useEffect(() => {
    setMounted(true); setWebgl(hasWebGL());
    let q: Quality = detectQuality();
    try { const saved = localStorage.getItem("class-city-quality") as Quality | null; if (saved) { q = saved; cityStore.set({ autoQuality: false }); } } catch { /* rien */ }
    cityStore.set({ quality: q, ready: false, entering: null, selected: null, hover: null });
    MAIN_BUILDINGS.forEach(b => b.href && router.prefetch(b.href));
    router.prefetch("/tableau-de-bord");
    fetchProperties(supabaseBrowser()).then(rows => setList(mergeProperties(rows)));
    const t = setTimeout(() => setHint(false), 9000);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { clearTimeout(t); document.body.style.overflow = prev; document.body.style.cursor = ""; cityStore.set({ entering: null, selected: null, hover: null }); };
  }, [router]);

  // Entrée dans un établissement : vol de caméra, fondu, puis navigation
  useEffect(() => {
    if (!entering) return;
    const b = list.find(x => x.id === entering);
    if (!b?.href) return;
    const t = setTimeout(() => router.push(b.href!), 1250);
    return () => clearTimeout(t);
  }, [entering, list, router]);

  const sel = useMemo(() => (selected && selected !== entering ? list.find(b => b.id === selected) ?? null : null), [selected, entering, list]);
  const setQuality = (q: Quality | "auto") => {
    if (q === "auto") { try { localStorage.removeItem("class-city-quality"); } catch { /* rien */ } cityStore.set({ autoQuality: true, quality: detectQuality() }); }
    else { try { localStorage.setItem("class-city-quality", q); } catch { /* rien */ } cityStore.set({ autoQuality: false, quality: q }); }
  };
  const counts = useMemo(() => ({ total: list.length, buyable: list.filter(b => b.kind === "buyable").length, free: list.filter(b => b.status === "disponible").length }), [list]);

  if (!mounted) return <div className="h-[60vh]" />;

  /* Repli sans WebGL : accès direct aux activités */
  if (!webgl) return (
    <div className="grid gap-4 sm:grid-cols-2">
      <p className="glass rounded-2xl p-4 text-sm text-ivory/80 sm:col-span-2">Ton appareil ne permet pas d'afficher la ville en 3D. Voici l'accès direct aux établissements.</p>
      {MAIN_BUILDINGS.map(b => <Link key={b.id} href={b.href!} className="glass rounded-3xl p-6 hover:-translate-y-1 transition"><div className="text-4xl">{ICON[b.archetype]}</div><div className="font-display text-2xl text-gold">{b.category}</div><p className="text-sm text-ivory/70">{b.tagline}</p></Link>)}
      <Link href="/tableau-de-bord" className="glass rounded-3xl p-6 sm:col-span-2 text-center">Ouvrir le tableau de bord →</Link>
    </div>
  );

  return (
    <div className="fixed inset-0 z-0 bg-[#0b0d1a]" aria-label="Ville de Class Casino">
      <CityCanvas list={list} />
      <ScreenLabels list={list} />

      {/* Chargement */}
      <AnimatePresence>{!ready && <motion.div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-[#0b0d1a]" exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
        <div className="text-center"><div className="font-display text-4xl text-gold">Class City</div><div className="mt-2 text-sm text-ivory/70">Construction de la ville…</div><div className="mx-auto mt-4 h-1 w-48 overflow-hidden rounded-full bg-white/10"><div className="h-full w-1/2 skeleton" /></div></div>
      </motion.div>}</AnimatePresence>

      {/* Titre */}
      <div className="pointer-events-none absolute left-3 top-[4.6rem] z-20 md:left-6">
        <div className="glass rounded-2xl px-4 py-2">
          <div className="font-display text-xl leading-tight text-gold sm:text-2xl">Class City</div>
          <div className="hidden text-[11px] text-ivory/70 sm:block">{username ? `Bienvenue, ${username} · ` : ""}{counts.total} bâtiments · {counts.free} biens à vendre</div>
        </div>
      </div>

      {/* Actions */}
      <div className="absolute right-3 top-[4.6rem] z-20 flex flex-col items-end gap-2 md:right-6">
        <Link href="/tableau-de-bord" aria-label="Tableau de bord" className="glass rounded-full px-3 py-2 text-sm text-ivory hover:text-gold sm:px-4"><span aria-hidden>📊</span><span className="hidden sm:inline"> Tableau de bord</span></Link>
        <button onClick={() => cityStore.set({ realEstate: !realEstate })} aria-label="Vue immobilier" className={`glass rounded-full px-3 py-2 text-sm sm:px-4 ${realEstate ? "text-gold ring-1 ring-gold/70" : "text-ivory"}`} aria-pressed={realEstate}><span aria-hidden>🏠</span><span className="hidden sm:inline"> Vue immobilier</span></button>
        <button onClick={() => cityStore.set({ resetTick: cityStore.get().resetTick + 1, selected: null })} aria-label="Recentrer la caméra" className="glass rounded-full px-3 py-2 text-sm text-ivory sm:px-4"><span aria-hidden>🎯</span><span className="hidden sm:inline"> Recentrer</span></button>
        <label className="glass flex items-center gap-2 rounded-full px-3 py-1.5 text-xs text-ivory/80"><span className="hidden sm:inline">Qualité</span>
          <select value={auto ? "auto" : quality} onChange={e => setQuality(e.target.value as Quality | "auto")} className="rounded-md bg-black/40 px-1 py-0.5 text-ivory outline-none">
            <option value="auto">Auto</option><option value="low">Basse</option><option value="medium">Moyenne</option><option value="high">Haute</option>
          </select>
        </label>
      </div>

      {/* Raccourcis vers les 4 établissements */}
      <nav aria-label="Établissements" className="absolute bottom-[6.2rem] left-1/2 z-20 flex -translate-x-1/2 gap-2">
        {MAIN_BUILDINGS.map(b => (
          <button key={b.id} onClick={() => cityStore.set({ selected: b.id, entering: b.id })} className="glass flex items-center gap-1.5 rounded-full px-3 py-2 text-xs text-ivory transition hover:scale-105 hover:text-gold sm:text-sm">
            <span aria-hidden>{ICON[b.archetype]}</span><span className="hidden sm:inline">{b.category}</span>
          </button>
        ))}
      </nav>

      {/* Légende immobilier */}
      {realEstate && <div className="glass absolute bottom-[10rem] left-3 z-20 rounded-2xl px-4 py-3 text-xs text-ivory/85 md:left-6">
        <div className="mb-1 font-semibold text-gold">Immobilier</div>
        <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />Disponible</div>
        <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-red-400" />Acheté</div>
        <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" />Occupé</div>
        <div className="mt-1 text-ivory/50">{counts.buyable} biens achetables</div>
      </div>}

      {/* Aide */}
      <AnimatePresence>{hint && ready && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="glass pointer-events-none absolute bottom-[9.4rem] left-1/2 z-20 -translate-x-1/2 rounded-full px-4 py-1.5 text-center text-[11px] text-ivory/85">
        <span className="hidden md:inline">Glisser : se déplacer · Clic droit : pivoter · Molette : zoomer · Clic sur un bâtiment : entrer</span>
        <span className="md:hidden">1 doigt : se déplacer · 2 doigts : pivoter et zoomer · Touche un bâtiment</span>
      </motion.div>}</AnimatePresence>

      {/* Fiche d'un bâtiment */}
      <AnimatePresence>{sel && <motion.aside key={sel.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }} className="glass absolute bottom-[9.5rem] right-3 z-30 w-[min(20rem,calc(100vw-1.5rem))] rounded-3xl p-5 text-ivory md:right-6 md:top-[16rem] md:bottom-auto">
        <button onClick={() => cityStore.set({ selected: null })} className="absolute right-3 top-3 rounded-full px-2 text-ivory/60 hover:text-ivory" aria-label="Fermer">✕</button>
        <div className="text-[11px] uppercase tracking-wider text-ivory/55">{DISTRICT_LABEL[sel.district]}</div>
        <h2 className="font-display text-2xl leading-tight text-gold">{sel.name}</h2>
        <p className="text-sm text-ivory/75">{sel.category}</p>
        {sel.tagline && <p className="mt-1 text-xs text-ivory/60">{sel.tagline}</p>}
        <dl className="mt-3 space-y-1.5 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-ivory/55">Statut</dt><dd className={sel.status === "disponible" ? "text-emerald-400" : sel.status === "achete" ? "text-red-400" : "text-ivory/80"}>{STATUS_LABEL[sel.status]}</dd></div>
          {sel.kind === "buyable" && <div className="flex justify-between gap-3"><dt className="text-ivory/55">Prix estimé</dt><dd className="tabular-nums text-gold">{formatPrice(sel.price)}</dd></div>}
          {sel.kind === "buyable" && <div className="flex justify-between gap-3"><dt className="text-ivory/55">Propriétaire</dt><dd>{sel.ownerName ?? "Aucun"}</dd></div>}
          <div className="flex justify-between gap-3"><dt className="text-ivory/55">Référence</dt><dd className="font-mono text-[11px] text-ivory/50">{sel.id}</dd></div>
        </dl>
        <div className="mt-4 flex gap-2">
          {sel.href && <Link href={sel.href} className="flex-1 rounded-full bg-gold px-4 py-2 text-center text-sm font-semibold text-ink">Entrer</Link>}
          {sel.kind === "buyable" && <button disabled title="Le système immobilier arrive bientôt" className="flex-1 cursor-not-allowed rounded-full border border-white/25 px-4 py-2 text-sm text-ivory/60">Acheter · bientôt</button>}
        </div>
      </motion.aside>}</AnimatePresence>

      {/* Fondu de transition à l'entrée d'un établissement */}
      <AnimatePresence>{entering && <motion.div className="pointer-events-none absolute inset-0 z-40 grid place-items-center bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45, delay: 0.75 }}>
        <div className="font-display text-3xl text-gold">{list.find(b => b.id === entering)?.category}</div>
      </motion.div>}</AnimatePresence>
    </div>
  );
}
