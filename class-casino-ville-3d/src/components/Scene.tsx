"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
export type Spot = { id: string; label: string; sub?: string; x: number; y: number; w: number; h: number; href: string };
export default function Scene({ src, alt, spots, ratio = 16 / 9, title, subtitle }: { src: string; alt: string; spots: Spot[]; ratio?: number; title: string; subtitle: string }) {
  const router = useRouter(); const rm = useReducedMotion(); const [loaded, setLoaded] = useState(false); const [zoom, setZoom] = useState<Spot | null>(null); const [hint, setHint] = useState(true);
  useEffect(() => { const t = setTimeout(() => setHint(false), 6000); spots.forEach(s => router.prefetch(s.href)); return () => clearTimeout(t); }, []);
  const go = (s: Spot) => { if (zoom) return; setZoom(s); setTimeout(() => router.push(s.href), rm ? 0 : 700); };
  const ox = zoom ? zoom.x + zoom.w / 2 : 50, oy = zoom ? zoom.y + zoom.h / 2 : 50;
  return (<div className="relative -mx-4 md:mx-0 h-[calc(100dvh-9.5rem)] md:h-auto overflow-x-auto md:overflow-hidden no-scrollbar md:rounded-3xl bg-black">
    <motion.div className="relative h-full w-[var(--w)] md:h-auto md:w-full overflow-hidden" style={{ aspectRatio: ratio, transformOrigin: `${ox}% ${oy}%`, ["--w" as any]: `calc((100dvh - 9.5rem) * ${ratio})` }} animate={zoom && !rm ? { scale: 2.6, filter: "blur(3px) brightness(.7)" } : { scale: 1 }} transition={{ duration: 0.7, ease: [0.5, 0, 0.2, 1] }}>
      {!loaded && <div className="absolute inset-0 skeleton grid place-items-center"><span className="glass rounded-full px-4 py-2 text-sm">Chargement de la salle…</span></div>}
      <img src={src} alt={alt} onLoad={() => setLoaded(true)} className={`kb absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${loaded ? "opacity-100" : "opacity-0"}`} />
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.55))" }} />
      {loaded && spots.map(s => (<button key={s.id} aria-label={`${s.label}${s.sub ? " : " + s.sub : ""}`} onClick={() => go(s)} className="group absolute rounded-2xl outline-none transition hover:bg-white/10 focus-visible:bg-white/10 hover:ring-1 hover:ring-white/50 focus-visible:ring-2 focus-visible:ring-white" style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%` }}>
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"><span className="absolute inline-flex h-4 w-4 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-white/70" /><span className="relative block h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_12px_#fff]" /></span>
        <span className="glass pointer-events-none absolute left-1/2 top-1/2 mt-4 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-xs opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-90"><b>{s.label}</b>{s.sub && <span className="text-ivory/70"> · {s.sub}</span>}</span></button>))}
    </motion.div>
    <Link href="/" className="glass absolute right-3 top-3 z-10 rounded-full px-3 py-1.5 text-sm md:right-5 md:top-5" aria-label="Retour à la ville">← Ville</Link>
    <div className="glass pointer-events-none absolute left-3 top-3 rounded-2xl px-4 py-2 md:left-5 md:top-5"><div className="font-display text-xl leading-tight">{title}</div><div className="text-xs text-ivory/70">{subtitle}</div></div>
    {hint && loaded && <div className="glass pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full px-4 py-1.5 text-xs md:bottom-5">Touche un objet de la salle pour y entrer</div>}
    <motion.div className="pointer-events-none absolute inset-0 bg-black" initial={{ opacity: 0 }} animate={{ opacity: zoom ? 1 : 0 }} transition={{ duration: 0.35, delay: zoom ? 0.4 : 0 }} />
  </div>);
}
