"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export default function Floor({ floor, title, hint, hub, children }: { floor: string; title: string; icon?: string; hint?: string; hub?: string; children: React.ReactNode }) {
  const p = usePathname(); if (hub && p === hub) return <>{children}</>;
  return (<div data-floor={floor} className="floor rounded-3xl p-4 md:p-8 min-h-[60vh]"><div className="flex items-center gap-3 mb-6"><Link href={hub ?? "/"} className="glass rounded-full px-3 py-1.5 text-sm whitespace-nowrap">← {hub ? "Retour à la salle" : "Ville"}</Link><span className="mx-auto font-display text-3xl text-gold">{title}</span><span className="w-16 hidden sm:block" /></div>{hint && <p className="text-center text-sm text-ivory/60 -mt-3 mb-6 max-w-xl mx-auto">{hint}</p>}{children}</div>);
}
export function Tile({ href, icon, title, desc }: { href: string; icon: string; title: string; desc: string }) {
  return (<Link href={href} className="card p-6 block hover:-translate-y-1 hover:border-gold transition"><div className="text-5xl mb-3 tile-icon">{icon}</div><h2 className="font-display text-2xl text-gold">{title}</h2><p className="text-sm text-ivory/70 mt-1">{desc}</p></Link>);
}
