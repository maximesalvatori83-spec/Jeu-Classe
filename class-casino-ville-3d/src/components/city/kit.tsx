"use client";
// Briques de construction réutilisées par tous les bâtiments.
import * as THREE from "three";
import { useMemo } from "react";
import { useCity } from "@/lib/city/store";
import type { FacadeStyle } from "@/lib/city/types";
import { cachedGeo, facadeBox, mats, signMaterial, unitBox, unitCyl, unitPlane, unitSphere, type SignOpts } from "./materials";

type V3 = [number, number, number];
type Mat = THREE.Material;

export const useDetail = () => useCity(s => s.quality !== "low");
export const useHigh = () => useCity(s => s.quality === "high");

/** Boîte (unité mise à l'échelle) */
export function Bx({ p, s, m, r, shadow = true }: { p: V3; s: V3; m: Mat; r?: V3; shadow?: boolean }) {
  return <mesh geometry={unitBox()} material={m} position={p} scale={s} rotation={r} castShadow={shadow} receiveShadow />;
}
/** Cylindre */
export function Cy({ p, r = 0.5, h = 1, m, seg = 16, rot, rt, shadow = true }: { p: V3; r?: number; h?: number; m: Mat; seg?: number; rot?: V3; rt?: number; shadow?: boolean }) {
  const geo = rt === undefined ? unitCyl(seg) : cachedGeo(`cy-${rt}-${seg}`, () => new THREE.CylinderGeometry(rt, 0.5, 1, seg));
  return <mesh geometry={geo} material={m} position={p} scale={[r * 2, h, r * 2]} rotation={rot} castShadow={shadow} receiveShadow />;
}
export function Sp({ p, r = 0.5, m, seg = 16, s }: { p: V3; r?: number; m: Mat; seg?: number; s?: V3 }) {
  return <mesh geometry={unitSphere(seg)} material={m} position={p} scale={s ?? [r * 2, r * 2, r * 2]} castShadow />;
}
/** Plan au sol dont la texture garde une échelle constante (UV en mètres / tile) */
export function Pl({ p, s, m, r = [-Math.PI / 2, 0, 0], tile = 6 }: { p: V3; s: [number, number]; m: Mat; r?: V3; tile?: number }) {
  const geo = cachedGeo(`pl|${s[0].toFixed(1)}|${s[1].toFixed(1)}|${tile}`, () => {
    const g = new THREE.PlaneGeometry(1, 1); const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * s[0]) / tile, (uv.getY(i) * s[1]) / tile);
    return g;
  });
  return <mesh geometry={geo} material={m} position={p} scale={[s[0], s[1], 1]} rotation={r} receiveShadow />;
}

/** Volume avec façade texturée (fenêtres éclairées) */
export function Fc({ p, s, style, seed = 0, shadow = true }: { p: V3; s: V3; style: FacadeStyle; seed?: number; shadow?: boolean }) {
  const M = mats();
  const geo = facadeBox(s[0], s[1], s[2], style, seed % 8, (seed >> 3) % 8);
  return <mesh geometry={geo} material={M.facades[style][seed % 2]} position={p} castShadow={shadow} receiveShadow />;
}

/** Enseigne lumineuse (plan double face) */
export function Sign({ text, p, w, h, o, r, k = 1.6 }: { text: string; p: V3; w: number; h: number; o?: SignOpts; r?: V3; k?: number }) {
  const m = useMemo(() => signMaterial(text, o, k), [text, o, k]);
  return <mesh geometry={unitPlane()} material={m} position={p} rotation={r} scale={[w, h, 1]} />;
}

/** Toit à deux pans (prisme), faîtage selon x */
export function Gable({ p, w, d, h, m, r }: { p: V3; w: number; d: number; h: number; m: Mat; r?: V3 }) {
  const geo = cachedGeo(`gable|${w}|${d}|${h}`, () => {
    const s = new THREE.Shape();
    s.moveTo(-d / 2 - 0.4, 0); s.lineTo(d / 2 + 0.4, 0); s.lineTo(0, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w + 0.6, bevelEnabled: false });
    g.translate(0, 0, -(w + 0.6) / 2); g.rotateY(Math.PI / 2); g.computeVertexNormals();
    return g;
  });
  return <mesh geometry={geo} material={m} position={p} rotation={r} castShadow receiveShadow />;
}

/** Fronton triangulaire (façade +z) */
export function Pediment({ p, w, h, depth, m }: { p: V3; w: number; h: number; depth: number; m: Mat }) {
  const geo = cachedGeo(`ped|${w}|${h}|${depth}`, () => {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return g;
  });
  return <mesh geometry={geo} material={m} position={p} castShadow receiveShadow />;
}

/** Rangée de colonnes */
export function Colonnade({ x0, x1, n, z, y = 0, h, r, m, capM }: { x0: number; x1: number; n: number; z: number; y?: number; h: number; r: number; m: Mat; capM?: Mat }) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1);
    out.push(<group key={i}><Cy p={[x, y + h / 2, z]} r={r} h={h} m={m} seg={14} /><Bx p={[x, y + h - 0.2, z]} s={[r * 2.6, 0.4, r * 2.6]} m={capM ?? m} /><Bx p={[x, y + 0.2, z]} s={[r * 2.6, 0.4, r * 2.6]} m={capM ?? m} /></group>);
  }
  return <>{out}</>;
}

/** Équipements de toiture (climatiseurs, réservoirs, antennes) */
export function RoofKit({ w, d, y, seed, tall = false }: { w: number; d: number; y: number; seed: number; tall?: boolean }) {
  const detail = useDetail();
  const M = mats();
  if (!detail) return null;
  const R = (k: number) => ((Math.sin(seed * 0.001 + k * 12.9898) * 43758.5453) % 1 + 1) % 1;
  const items = [];
  const n = 2 + Math.floor(R(1) * 3);
  for (let i = 0; i < n; i++) {
    const x = (R(i + 2) - 0.5) * w * 0.6, z = (R(i + 7) - 0.5) * d * 0.6;
    const t = R(i + 11);
    if (t < 0.45) items.push(<Bx key={i} p={[x, y + 0.7, z]} s={[2.2, 1.4, 1.6]} m={M.metal} />);
    else if (t < 0.75) items.push(<Cy key={i} p={[x, y + 1.4, z]} r={1.2} h={2.8} m={M.wood} seg={12} />);
    else items.push(<Bx key={i} p={[x, y + 1.2, z]} s={[3.5, 2.4, 3]} m={M.concreteDark} />);
  }
  if (tall) items.push(<group key="ant"><Cy p={[0, y + 5, 0]} r={0.15} h={10} m={M.steel} seg={6} /><Sp p={[0, y + 10.2, 0]} r={0.35} m={M.aviation} seg={8} /></group>);
  return <>{items}</>;
}

/** Acrotère (rebord de toit) */
export function Parapet({ w, d, y, m, t = 0.4, h = 1 }: { w: number; d: number; y: number; m: Mat; t?: number; h?: number }) {
  return (<>
    <Bx p={[0, y + h / 2, d / 2 - t / 2]} s={[w, h, t]} m={m} shadow={false} /><Bx p={[0, y + h / 2, -d / 2 + t / 2]} s={[w, h, t]} m={m} shadow={false} />
    <Bx p={[w / 2 - t / 2, y + h / 2, 0]} s={[t, h, d]} m={m} shadow={false} /><Bx p={[-w / 2 + t / 2, y + h / 2, 0]} s={[t, h, d]} m={m} shadow={false} />
    <Bx p={[0, y + 0.05, 0]} s={[w - 0.2, 0.1, d - 0.2]} m={mats().roofGravel} shadow={false} />
  </>);
}

/** Panneau « À VENDRE » planté devant les biens achetables */
export function ForSale({ p }: { p: V3 }) {
  const M = mats();
  const detail = useDetail();
  if (!detail) return null;
  return (<group position={p}>
    <Cy p={[-0.9, 1.1, 0]} r={0.07} h={2.2} m={M.darkMetal} seg={6} shadow={false} /><Cy p={[0.9, 1.1, 0]} r={0.07} h={2.2} m={M.darkMetal} seg={6} shadow={false} />
    <Sign text="À VENDRE" p={[0, 1.9, 0.05]} w={2.4} h={0.9} o={{ color: "#ffffff", bg: "#b3141c", font: "Helvetica, Arial, sans-serif", w: 512, h: 192, sub: "Class Immo", subColor: "#ffd166" }} k={1.1} />
  </group>);
}

/** Petit arbre isolé (pour les parcelles ; les alignements utilisent l'instanciation) */
export function Tree({ p, s = 1, m }: { p: V3; s?: number; m?: Mat }) {
  const M = mats();
  return (<group position={p} scale={s}>
    <Cy p={[0, 1.2, 0]} r={0.22} h={2.4} m={M.wood} seg={6} />
    <Sp p={[0, 3.4, 0]} r={1.7} m={m ?? M.green} seg={10} />
    <Sp p={[0.5, 4.3, 0.2]} r={1.1} m={m ?? M.green} seg={8} />
  </group>);
}

/** Voiture garée (statique) */
export function ParkedCar({ p, rot = 0, color }: { p: V3; rot?: number; color: Mat }) {
  const M = mats();
  return (<group position={p} rotation={[0, rot, 0]}>
    <Bx p={[0, 0.55, 0]} s={[1.8, 0.7, 4.2]} m={color} shadow={false} />
    <Bx p={[0, 1.15, -0.2]} s={[1.6, 0.55, 2.2]} m={M.glass} shadow={false} />
  </group>);
}
