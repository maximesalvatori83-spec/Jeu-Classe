"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
const I = { home: <path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />, casino: <><rect x="4" y="4" width="16" height="16" rx="3" /><circle cx="9" cy="9" r="1" fill="currentColor" /><circle cx="15" cy="9" r="1" fill="currentColor" /><circle cx="9" cy="15" r="1" fill="currentColor" /><circle cx="15" cy="15" r="1" fill="currentColor" /></>, bank: <path d="M3 9 12 4l9 5H3zM5 11v7M10 11v7M14 11v7M19 11v7M3 20h18" />, bet: <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 20h8M10 17h4" />, cards: <><rect x="5" y="3" width="11" height="15" rx="2" /><path d="M9 21h8a2 2 0 0 0 2-2V8" /></> };
const TABS = [{ h: "/", l: "Ville", i: I.home, m: (p: string) => p === "/" }, { h: "/casino", l: "Casino", i: I.casino, m: (p: string) => p.startsWith("/casino") || p.startsWith("/poker") }, { h: "/banque", l: "Banque", i: I.bank, m: (p: string) => p.startsWith("/banque") },
  { h: "/paris", l: "Paris", i: I.bet, m: (p: string) => p.startsWith("/paris") }, { h: "/cartes", l: "Cartes", i: I.cards, m: (p: string) => ["/cartes", "/shop", "/collection", "/marche", "/echanges"].some(x => p.startsWith(x)) }];
export default function BottomNav() {
  const p = usePathname();
  return (<nav aria-label="Navigation principale" className="glass fixed bottom-3 left-3 right-3 z-40 mx-auto flex max-w-md justify-around rounded-3xl px-2 py-2 pb-[max(.5rem,env(safe-area-inset-bottom))]">{TABS.map(t => { const on = t.m(p);
    return (<Link key={t.h} href={t.h} aria-current={on ? "page" : undefined} className="relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[10px]">{on && <motion.span layoutId="navpill" className="absolute inset-0 rounded-2xl bg-white/15 shadow-[0_0_20px_-4px_rgba(255,255,255,.5)]" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
      <svg viewBox="0 0 24 24" className={`relative h-6 w-6 transition ${on ? "scale-110 text-gold" : "text-ivory/70"}`} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{t.i}</svg><span className={`relative ${on ? "text-ivory" : "text-ivory/60"}`}>{t.l}</span></Link>); })}</nav>);
}
