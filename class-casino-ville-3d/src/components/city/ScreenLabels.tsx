"use client";
// Étiquettes HTML au-dessus des bâtiments (positions calculées par LabelProjector dans la scène 3D).
import { useEffect, useMemo, useRef } from "react";
import type { CityBuilding } from "@/lib/city/types";
import { onBuildingClick, screenPos, useCity } from "@/lib/city/store";

/** À placer hors du Canvas, dans un conteneur de même taille */
export function ScreenLabels({ list }: { list: CityBuilding[] }) {
  const hover = useCity(s => s.hover);
  const entering = useCity(s => s.entering);
  const mains = useMemo(() => list.filter(b => b.kind === "main"), [list]);
  const hb = useMemo(() => (hover ? list.find(b => b.id === hover && b.kind !== "main") ?? null : null), [list, hover]);
  const refs = useRef(new Map<string, HTMLElement>());
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      refs.current.forEach((el, id) => {
        const p = screenPos.get(id);
        if (!p) { el.style.opacity = "0"; return; }
        el.style.transform = `translate(-50%, -100%) translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
        el.style.opacity = p.on ? "1" : "0";
        el.style.pointerEvents = p.on && el.dataset.click ? "auto" : "none";
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  const reg = (id: string) => (el: HTMLElement | null) => { if (el) refs.current.set(id, el); else refs.current.delete(id); };
  return (<div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
    {!entering && mains.map(b => (
      <button key={b.id} ref={reg(b.id)} data-click="1" onClick={() => onBuildingClick(b)} style={{ opacity: 0 }}
        className="glass absolute left-0 top-0 whitespace-nowrap rounded-2xl px-3 py-1.5 text-center text-ivory transition-[opacity] duration-300 hover:brightness-125">
        <div className="font-display text-lg leading-tight text-gold">{b.category}</div>
        <div className="hidden text-[10px] text-ivory/75 md:block">{b.tagline}</div>
      </button>
    ))}
    {hb && <div key={hb.id} ref={reg(hb.id)} style={{ opacity: 0 }} className="glass absolute left-0 top-0 whitespace-nowrap rounded-full px-3 py-1 text-xs text-ivory shadow-lg">
      <b className="text-gold">{hb.name}</b> <span className="text-ivory/70">· {hb.category}</span>
    </div>}
  </div>);
}
