"use client";
// Tous les types de bâtiments de la ville (hors établissements principaux).
// Repère local : emprise centrée sur l'origine, façade principale tournée vers +z.
import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { CityBuilding, FacadeStyle } from "@/lib/city/types";
import { rng } from "@/lib/city/layout";
import { cachedGeo, FACADES, makeTicker, mats, unitBox, unitPlane, unitSphere } from "./materials";
import { Bx, Colonnade, Cy, Fc, ForSale, Gable, Parapet, ParkedCar, Pediment, Pl, RoofKit, Sign, Sp, useDetail, useHigh } from "./kit";
import { Fountain } from "./landmarks";
import { Instances, Palm } from "./props";

type P = { b: CityBuilding };
type V3 = [number, number, number];
const PI = Math.PI;
const up = (s: string) => s.toUpperCase();

const CAR_COLORS = ["#b3141c", "#1d4ed8", "#e5e5e5", "#111111", "#6b7280", "#0f766e", "#d4af37", "#f59e0b", "#7c3aed", "#1f2937"];
const carMats = new Map<string, THREE.MeshStandardMaterial>();
export const carMat = (i: number) => { const c = CAR_COLORS[Math.abs(i) % CAR_COLORS.length]; let m = carMats.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.6 }); carMats.set(c, m); } return m; };

/* Cylindre avec façade texturée (tours rondes, tour TV) */
function facadeCyl(r: number, h: number, style: FacadeStyle) {
  const f = FACADES[style];
  return cachedGeo(`fcyl|${r}|${h}|${style}`, () => {
    const g = new THREE.CylinderGeometry(r, r, h, 40, 1, true);
    const uv = g.attributes.uv; const circ = 2 * PI * r;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * circ) / (f.bayW * 8), (uv.getY(i) * h) / (f.floorH * 8));
    uv.needsUpdate = true; return g;
  });
}

/* Hall d'entrée vitré éclairé */
function Lobby({ w, d, h = 4.5, warm = true }: { w: number; d: number; h?: number; warm?: boolean }) {
  const M = mats();
  return (<>
    <Bx p={[0, h / 2, 0]} s={[w - 1.2, h, d - 1.2]} m={warm ? M.lobby : M.lobbyCool} />
    <Bx p={[0, h + 0.3, 0]} s={[w + 0.2, 0.6, d + 0.2]} m={M.concreteDark} />
    {[-1, 1].map(sx => [-1, 1].map(sz => <Bx key={`${sx}${sz}`} p={[sx * (w / 2 - 0.4), h / 2, sz * (d / 2 - 0.4)]} s={[0.8, h, 0.8]} m={M.concreteDark} />))}
  </>);
}

function CompanySign({ name, y, z, w, color = "#ffffff", glow = "#9fd3ff" }: { name: string; y: number; z: number; w: number; color?: string; glow?: string }) {
  return <Sign text={up(name)} p={[0, y, z + 0.12]} w={w} h={w / 5.5} o={{ color, glow, font: "Helvetica, Arial, sans-serif", weight: "700" }} k={1.7} />;
}

/* ==================== Tours ==================== */
export function Tower({ b }: P) {
  const M = mats();
  const st = b.style ?? "glassBlue";
  const w = Math.min(b.w - 2, 15), d = Math.min(b.d - 2, 14);
  const v = b.seed % 4, H = b.h;
  return (<group>
    <Lobby w={w} d={d} />
    <Fc p={[0, 4.8 + (H - 4.8) / 2, 0]} s={[w, H - 4.8, d]} style={st} seed={b.seed} />
    {(st.startsWith("glass")) && [-1, 1].map(s => <Bx key={s} p={[s * (w / 2 + 0.1), H / 2 + 2.4, d / 2 - 0.2]} s={[0.4, H - 4.8, 0.4]} m={M.darkMetal} />)}
    {v === 0 && <><Parapet w={w} d={d} y={H} m={M.concreteDark} /><RoofKit w={w} d={d} y={H} seed={b.seed} tall={H > 50} /></>}
    {v === 1 && <><Bx p={[0, H + 0.6, 0]} s={[w + 0.4, 1.2, d + 0.4]} m={M.darkMetal} /><Cy p={[0, H + 8, 0]} r={0.6} rt={0.02} h={14} m={M.steel} seg={8} /><Sp p={[0, H + 15, 0]} r={0.35} m={M.aviation} seg={8} /></>}
    {v === 2 && <><Fc p={[0, H + 3, 0]} s={[w * 0.7, 6, d * 0.7]} style={st} seed={b.seed + 9} /><Bx p={[0, H + 6.4, 0]} s={[w * 0.72, 0.8, d * 0.72]} m={M.darkMetal} /><Fc p={[0, H + 9, 0]} s={[w * 0.4, 4.4, d * 0.4]} style={st} seed={b.seed + 3} /></>}
    {v === 3 && <><Bx p={[0, H + 1.2, 0]} s={[w + 0.3, 2.4, d + 0.3]} m={M.darkMetal} /><Bx p={[0, H + 1.2, d / 2 + 0.2]} s={[w + 0.3, 0.2, 0.1]} m={M.neonBlue} shadow={false} /><RoofKit w={w} d={d} y={H + 2.4} seed={b.seed} /></>}
    {H > 28 && b.kind === "buyable" && b.district === "finance" && <CompanySign name={b.name} y={H - 3} z={d / 2} w={Math.min(w - 1, 12)} color={st === "glassGold" ? "#ffe2a0" : "#ffffff"} />}
    {b.kind === "buyable" && <ForSale p={[w / 2 - 1, 0, d / 2 + 2]} />}
  </group>);
}

export function Setback({ b }: P) {
  const M = mats();
  const st = b.style ?? "office"; const w = b.w - 2, d = b.d - 2, H = b.h;
  const h1 = H * 0.48, h2 = H * 0.3, h3 = H * 0.22;
  return (<group>
    <Lobby w={w} d={d} h={4.2} warm />
    <Fc p={[0, 4.5 + (h1 - 4.5) / 2, 0]} s={[w, h1 - 4.5, d]} style={st} seed={b.seed} />
    <Bx p={[0, h1 + 0.3, 0]} s={[w + 0.4, 0.6, d + 0.4]} m={M.stoneDark} />
    <Fc p={[0, h1 + 0.6 + h2 / 2, 0]} s={[w * 0.78, h2, d * 0.78]} style={st} seed={b.seed + 1} />
    <Bx p={[0, h1 + h2 + 0.9, 0]} s={[w * 0.78 + 0.4, 0.6, d * 0.78 + 0.4]} m={M.stoneDark} />
    <Fc p={[0, h1 + h2 + 1.2 + h3 / 2, 0]} s={[w * 0.55, h3, d * 0.55]} style={st} seed={b.seed + 2} />
    <Bx p={[0, H + 1.6, 0]} s={[w * 0.55 + 0.3, 0.8, d * 0.55 + 0.3]} m={M.stoneDark} />
    <Cy p={[0, H + 5, 0]} r={0.9} rt={0.05} h={6} m={M.goldDark} seg={8} />
    <Bx p={[0, h1 + 1.2, d / 2 + 0.25]} s={[w, 0.15, 0.15]} m={M.warmLight} shadow={false} />
    {b.district === "finance" && <CompanySign name={b.name} y={h1 - 2.4} z={d / 2} w={Math.min(w - 1, 11)} color="#ffe9c0" glow="#ffc94a" />}
    <ForSale p={[w / 2 - 1, 0, d / 2 + 2]} />
  </group>);
}

export function RoundTower({ b }: P) {
  const M = mats();
  const st = b.style ?? "glassBlue"; const r = Math.min(b.w, b.d) / 2 - 1.2, H = b.h;
  const geo = facadeCyl(r, H - 5, st);
  return (<group>
    <Cy p={[0, 2.5, 0]} r={r + 0.4} h={5} m={M.lobbyCool} seg={32} />
    <mesh geometry={geo} material={M.facades[st][b.seed % 2]} position={[0, 5 + (H - 5) / 2, 0]} castShadow receiveShadow />
    <Cy p={[0, H + 0.3, 0]} r={r + 0.3} h={0.6} m={M.darkMetal} seg={32} />
    <Cy p={[0, H + 2, 0]} r={r * 0.7} h={3} m={M.glass} seg={32} />
    <Cy p={[0, H + 0.62, 0]} r={r + 0.32} h={0.12} m={M.neonBlue} seg={40} shadow={false} />
    <Cy p={[0, H + 7, 0]} r={0.3} rt={0.05} h={8} m={M.steel} seg={6} />
    <Sp p={[0, H + 11.2, 0]} r={0.3} m={M.aviation} seg={8} />
    <ForSale p={[r - 1, 0, r + 2]} />
  </group>);
}

/* ==================== Bourse (style Wall Street) ==================== */
export function Bourse({ b }: P) {
  const M = mats();
  const ticker = useMemo(() => makeTicker("CAC 40 ▲ 1,24%   CLASS ▲ 4,80%   OR ▲ 0,62%   NASDAQ ▼ 0,35%   EUR/USD 1,0842   PÉTROLE ▼ 1,10%   ", "#38f28a"), []);
  const tm = useMemo(() => { const m = new THREE.MeshBasicMaterial({ map: ticker, toneMapped: false }); m.color.setScalar(1.6); return m; }, [ticker]);
  useFrame(({ clock }) => { ticker.offset.x = (clock.elapsedTime * 0.03) % 1; });
  const w = b.w - 1, d = b.d - 1;
  return (<group>
    <Bx p={[0, 1, -1]} s={[w, 2, d - 2]} m={M.stoneDark} />
    {[0, 1, 2, 3, 4].map(i => <Bx key={i} p={[0, 0.2 + i * 0.4, d / 2 - 0.4 - i * 0.6]} s={[w * 0.7, 0.4, 1.2]} m={M.marble} />)}
    <Fc p={[0, 2 + 9, -3]} s={[w, 18, d - 6]} style="stone" seed={b.seed} />
    <Bx p={[0, 20.4, -3]} s={[w + 0.6, 1, d - 5.4]} m={M.stone} />
    <Colonnade x0={-w / 2 + 3} x1={w / 2 - 3} n={6} z={d / 2 - 3.6} y={2} h={13} r={0.85} m={M.marble} capM={M.stone} />
    <Bx p={[0, 15.8, d / 2 - 3.6]} s={[w - 3, 1.8, 3]} m={M.stone} />
    <Pediment p={[0, 16.7, d / 2 - 3.6]} w={w - 2.4} h={4} depth={3.2} m={M.stone} />
    <Sign text="BOURSE" p={[0, 15.8, d / 2 - 2.05]} w={10} h={1.5} o={{ color: "#f5e6c0", glow: "#d4af37" }} k={1.5} />
    <Bx p={[0, 8, d / 2 - 5.4]} s={[w - 6, 10, 0.3]} m={M.windowWarm} shadow={false} />
    {/* grand drapeau sur la façade */}
    <Bx p={[0, 11.5, d / 2 - 4.9]} s={[8, 5, 0.1]} m={M.navy} shadow={false} />
    <Bx p={[0, 11.5, d / 2 - 4.8]} s={[8, 0.6, 0.1]} m={M.white} shadow={false} />
    <mesh geometry={unitPlane()} material={tm} position={[0, 2.9, d / 2 - 0.25]} scale={[w - 0.4, 0.9, 1]} />
    <mesh geometry={unitPlane()} material={tm} position={[w / 2 + 0.05, 17, -3]} rotation={[0, PI / 2, 0]} scale={[d - 6, 1, 1]} />
  </group>);
}

/* ==================== Hôtels ==================== */
export function Hotel({ b }: P) {
  const M = mats();
  const st = b.style ?? "stone"; const w = b.w - 4, d = Math.min(b.d - 2, 13), H = b.h;
  return (<group>
    <Bx p={[0, 3, 0]} s={[b.w - 1, 6, d + 1]} m={st === "stone" ? M.stoneDark : M.blackMarble} />
    <Bx p={[0, 2.5, d / 2 + 0.55]} s={[b.w - 6, 4, 0.2]} m={M.lobby} shadow={false} />
    <Bx p={[0, 4.6, d / 2 + 2.5]} s={[12, 0.5, 4]} m={M.goldDark} />
    <Bx p={[0, 4.3, d / 2 + 2.5]} s={[11.6, 0.08, 3.6]} m={M.warmLight} shadow={false} />
    <Fc p={[0, 6 + (H - 6) / 2, -0.5]} s={[w, H - 6, d - 1]} style={st} seed={b.seed} />
    <Bx p={[0, H + 0.5, -0.5]} s={[w + 0.6, 1, d - 0.4]} m={M.goldDark} />
    <Bx p={[0, H + 1.6, -0.5]} s={[w * 0.6, 1.6, d * 0.5]} m={M.glass} />
    <Bx p={[w * 0.25, H + 1.1, -0.5]} s={[5, 0.2, 3]} m={M.pool} shadow={false} />
    <Sign text="HÔTEL" p={[0, H - 2.4, d / 2 - 0.35]} w={8} h={2.2} o={{ color: "#fff3d6", glow: "#ffc94a" }} k={2} />
    <Sign text={up(b.name)} p={[0, 7.4, d / 2 + 0.6]} w={14} h={1.6} o={{ color: "#ffe2a0", glow: "#ffb020", font: "Georgia, serif" }} k={1.8} />
    <ForSale p={[b.w / 2 - 2, 0, d / 2 + 4]} />
  </group>);
}

/* ==================== Logements ==================== */
export function Apartments({ b }: P) {
  const M = mats(); const detail = useDetail();
  const st = b.style ?? "brick"; const w = b.w - 2.5, d = b.d - 3, H = b.h;
  const fh = FACADES[st].floorH;
  const floors = Math.floor((H - 4) / fh);
  const shops = b.seed % 3 === 0;
  const balcM = st === "whiteModern" ? M.glassLight : M.concreteLight;
  return (<group>
    <Bx p={[0, 2, 0]} s={[w, 4, d]} m={shops ? M.shopWindow : M.concreteDark} />
    {shops && <mesh geometry={unitPlane()} material={M.awningGreen} position={[0, 3.7, d / 2 + 0.9]} rotation={[-PI / 2 + 0.4, 0, 0]} scale={[w - 1, 2, 1]} />}
    <Fc p={[0, 4 + (H - 4) / 2, 0]} s={[w, H - 4, d]} style={st} seed={b.seed} />
    <Bx p={[0, H + 0.25, 0]} s={[w + 0.5, 0.5, d + 0.5]} m={st === "brick" ? M.stone : M.concreteLight} />
    {detail && Array.from({ length: floors }, (_, i) => i).filter(i => i % (st === "whiteModern" ? 1 : 2) === 0).map(i => (
      <group key={i}>
        <Bx p={[0, 4 + (i + 1) * fh - 0.1, d / 2 + 0.6]} s={[w * 0.8, 0.2, 1.2]} m={balcM} shadow={false} />
        <Bx p={[0, 4 + (i + 1) * fh + 0.45, d / 2 + 1.15]} s={[w * 0.8, 0.9, 0.06]} m={st === "whiteModern" ? M.glassLight : M.darkMetal} shadow={false} />
      </group>))}
    {st === "brick" ? <Gable p={[0, H + 0.5, 0]} w={w} d={d} h={3.5} m={M.roofSlate} /> : <><Parapet w={w} d={d} y={H} m={M.concreteLight} h={0.8} /><RoofKit w={w} d={d} y={H} seed={b.seed} /></>}
    <Bx p={[0, 3.2, d / 2 + 1.4]} s={[3.4, 0.3, 2.6]} m={M.concreteDark} />
    <ForSale p={[w / 2 - 0.5, 0, d / 2 + 2.2]} />
  </group>);
}

function Garden({ w, d, fence = true, m }: { w: number; d: number; fence?: boolean; m?: THREE.Material }) {
  const M = mats(); const detail = useDetail();
  return (<>
    <Pl p={[0, 0.32, 0]} s={[w, d]} m={M.grass} />
    {fence && detail && <>
      <Bx p={[0, 0.6, d / 2 - 0.05]} s={[w, 0.9, 0.08]} m={m ?? M.white} shadow={false} /><Bx p={[0, 0.6, -d / 2 + 0.05]} s={[w, 0.9, 0.08]} m={m ?? M.white} shadow={false} />
      <Bx p={[w / 2 - 0.05, 0.6, 0]} s={[0.08, 0.9, d]} m={m ?? M.white} shadow={false} /><Bx p={[-w / 2 + 0.05, 0.6, 0]} s={[0.08, 0.9, d]} m={m ?? M.white} shadow={false} />
    </>}
  </>);
}

export function House({ b }: P) {
  const M = mats(); const R = rng(b.seed);
  const wallM = [M.cream, M.white, M.plaster, M.brick][Math.floor(R() * 4)];
  const roofM = R() < 0.6 ? M.roofTile : M.roofSlate;
  const hw = b.w * 0.5, hd = b.d * 0.42;
  return (<group>
    <Garden w={b.w - 0.6} d={b.d - 0.6} />
    <Pl p={[b.w * 0.3, 0.34, b.d * 0.3]} s={[3.4, b.d * 0.4]} m={M.paving} />
    <group position={[-b.w * 0.12, 0.3, -0.5]}>
      <Bx p={[0, 2.8, 0]} s={[hw, 5.6, hd]} m={wallM} />
      <Gable p={[0, 5.6, 0]} w={hw} d={hd} h={3} m={roofM} />
      <Bx p={[hw * 0.25, 7.6, -hd * 0.2]} s={[0.9, 2.2, 0.9]} m={M.brick} />
      {[-0.28, 0.28].map(x => [1.6, 4.2].map(y => <Bx key={`${x}${y}`} p={[x * hw, y, hd / 2 + 0.05]} s={[1.3, 1.3, 0.1]} m={R() < 0.6 ? M.windowWarm : M.glass} shadow={false} />))}
      <Bx p={[0, 1.2, hd / 2 + 0.05]} s={[1, 2.2, 0.1]} m={M.wood} shadow={false} />
      <Bx p={[0, 2.6, hd / 2 + 0.6]} s={[2.4, 0.15, 1.2]} m={roofM} shadow={false} />
    </group>
    {/* garage */}
    <group position={[b.w * 0.3, 0.3, -b.d * 0.05]}>
      <Bx p={[0, 1.6, 0]} s={[3.8, 3.2, 5]} m={wallM} />
      <Bx p={[0, 3.3, 0]} s={[4.2, 0.3, 5.4]} m={M.roofDark} />
      <Bx p={[0, 1.3, 2.52]} s={[3, 2.4, 0.06]} m={M.concreteLight} shadow={false} />
    </group>
    <ParkedCar p={[b.w * 0.3, 0.3, b.d * 0.33]} color={carMat(b.seed)} />
    <ForSale p={[-b.w / 2 + 1.5, 0, b.d / 2 - 1]} />
  </group>);
}

export function SmallHouse({ b }: P) {
  const M = mats(); const R = rng(b.seed);
  const wallM = [M.plaster, M.cream, M.concreteLight][Math.floor(R() * 3)];
  const hw = Math.min(b.w * 0.62, 8), hd = Math.min(b.d * 0.55, 7);
  return (<group>
    <Garden w={b.w - 0.6} d={b.d - 0.6} m={M.wood} />
    <group position={[0, 0.3, -0.6]}>
      <Bx p={[0, 1.6, 0]} s={[hw, 3.2, hd]} m={wallM} />
      <Gable p={[0, 3.2, 0]} w={hw} d={hd} h={1.8} m={R() < 0.5 ? M.roofTile : M.roofDark} />
      <Bx p={[-hw * 0.25, 1.6, hd / 2 + 0.05]} s={[1, 1, 0.1]} m={R() < 0.7 ? M.windowWarm : M.glass} shadow={false} />
      <Bx p={[hw * 0.25, 1.1, hd / 2 + 0.05]} s={[0.9, 2, 0.1]} m={M.wood} shadow={false} />
      <Bx p={[hw * 0.4, 1.6, -hd / 2 - 0.05]} s={[0.9, 0.9, 0.1]} m={M.windowWarm} shadow={false} />
    </group>
    {R() < 0.5 && <ParkedCar p={[hw / 2 + 1.6, 0.3, 1]} color={carMat(b.seed + 3)} />}
    <ForSale p={[-b.w / 2 + 1.2, 0, b.d / 2 - 0.8]} />
  </group>);
}

export function Villa({ b }: P) {
  const M = mats(); const detail = useDetail();
  return (<group>
    <Garden w={b.w} d={b.d} fence={false} />
    {detail && <><Bx p={[0, 0.9, b.d / 2 - 0.4]} s={[b.w, 1.2, 0.8]} m={M.green} /><Bx p={[0, 0.9, -b.d / 2 + 0.4]} s={[b.w, 1.2, 0.8]} m={M.green} /><Bx p={[b.w / 2 - 0.4, 0.9, 0]} s={[0.8, 1.2, b.d]} m={M.green} /><Bx p={[-b.w / 2 + 0.4, 0.9, 0]} s={[0.8, 1.2, b.d]} m={M.green} /></>}
    <Pl p={[-b.w * 0.3, 0.34, b.d * 0.3]} s={[4, b.d * 0.45]} m={M.paving} />
    {/* volumes en porte-à-faux */}
    <Bx p={[1, 2.2, -2]} s={[b.w * 0.55, 3.8, b.d * 0.4]} m={M.white} />
    <Bx p={[1, 2.1, -2 + b.d * 0.2 + 0.05]} s={[b.w * 0.5, 3, 0.15]} m={M.windowWarm} shadow={false} />
    <Bx p={[-1.5, 5.9, -1]} s={[b.w * 0.5, 3.4, b.d * 0.38]} m={M.blackMarble} />
    <Bx p={[-1.5, 5.9, -1 + b.d * 0.19 + 0.05]} s={[b.w * 0.46, 2.6, 0.12]} m={M.windowWarm} shadow={false} />
    <Bx p={[-1.5, 7.75, -1]} s={[b.w * 0.52, 0.3, b.d * 0.42]} m={M.white} />
    <Bx p={[1, 4.25, -2]} s={[b.w * 0.57, 0.3, b.d * 0.42]} m={M.woodLight} />
    {/* piscine et terrasse */}
    <Bx p={[3, 0.38, b.d * 0.24]} s={[b.w * 0.42, 0.12, 5.2]} m={M.woodLight} shadow={false} />
    <Bx p={[3, 0.42, b.d * 0.24]} s={[b.w * 0.36, 0.1, 3.6]} m={M.pool} shadow={false} />
    {/* garage */}
    <Bx p={[-b.w * 0.3, 1.7, -b.d * 0.12]} s={[5.5, 3.4, 6]} m={M.white} />
    <Bx p={[-b.w * 0.3, 1.5, -b.d * 0.12 + 3.02]} s={[4.6, 2.6, 0.06]} m={M.woodLight} shadow={false} />
    <ParkedCar p={[-b.w * 0.3, 0.32, b.d * 0.22]} color={carMat(b.seed)} />
    {detail && <><Palm p={[b.w * 0.35, 0.3, b.d * 0.35]} s={0.8} /><Palm p={[-b.w * 0.05, 0.3, b.d * 0.38]} s={0.7} /></>}
    <ForSale p={[-b.w / 2 + 2, 0, b.d / 2 + 1]} />
  </group>);
}

/* ==================== Commerces ==================== */
function Shopfront({ b, awning, sign, glow, floors = 2, style = "plaster", terrace = false }: { b: CityBuilding; awning: THREE.Material; sign: string; glow: string; floors?: number; style?: FacadeStyle; terrace?: boolean }) {
  const M = mats(); const detail = useDetail();
  const w = b.w - 2, d = b.d - 6, upH = floors * FACADES[style].floorH;
  return (<group position={[0, 0, -2]}>
    <Bx p={[0, 2.2, 0]} s={[w, 4.4, d]} m={M.concreteDark} />
    <Bx p={[0, 2, d / 2 + 0.05]} s={[w - 1.5, 3.4, 0.2]} m={M.shopWindow} shadow={false} />
    {upH > 0 && <Fc p={[0, 4.4 + upH / 2, 0]} s={[w, upH, d]} style={style} seed={b.seed} />}
    <Bx p={[0, 4.4 + upH + 0.3, 0]} s={[w + 0.4, 0.6, d + 0.4]} m={M.stoneDark} />
    <mesh geometry={unitPlane()} material={awning} position={[0, 3.7, d / 2 + 1.1]} rotation={[-PI / 2 + 0.42, 0, 0]} scale={[w - 0.6, 2.4, 1]} castShadow />
    <Sign text={sign} p={[0, 5.1, d / 2 + 0.2]} w={Math.min(w - 1, 11)} h={1.4} o={{ color: "#ffffff", glow, font: "Helvetica, Arial, sans-serif" }} k={1.9} />
    {terrace && detail && [-4, 0, 4].map(x => <group key={x} position={[x, 0.3, d / 2 + 4.2]}>
      <Cy p={[0, 0.5, 0]} r={0.6} h={0.06} m={M.white} seg={10} shadow={false} /><Cy p={[0, 0.25, 0]} r={0.05} h={0.5} m={M.darkMetal} seg={4} shadow={false} />
      <Cy p={[0, 2.4, 0]} r={1.5} rt={0.02} h={0.6} m={awning} seg={8} /><Cy p={[0, 1.3, 0]} r={0.04} h={2.2} m={M.darkMetal} seg={4} shadow={false} />
    </group>)}
  </group>);
}
export const Restaurant = ({ b }: P) => <><Shopfront b={b} awning={mats().awningRed} sign={up(b.name)} glow="#ff6b6b" terrace /><ForSale p={[b.w / 2 - 1.5, 0, b.d / 2 - 0.5]} /></>;
export const Cafe = ({ b }: P) => <><Shopfront b={b} awning={mats().awningGreen} sign={up(b.name)} glow="#ffd166" style="stone" terrace /><ForSale p={[b.w / 2 - 1.5, 0, b.d / 2 - 0.5]} /></>;
export const Boutique = ({ b }: P) => <><Shopfront b={b} awning={mats().awningBlue} sign={up(b.name)} glow="#c4a1ff" style="stone" /><ForSale p={[b.w / 2 - 1.5, 0, b.d / 2 - 0.5]} /></>;
export function Electronics({ b }: P) {
  const M = mats();
  return (<group>
    <Fc p={[0, 5, -2]} s={[b.w - 2, 10, b.d - 6]} style="glassDark" seed={b.seed} />
    <Bx p={[0, 2.2, (b.d - 6) / 2 - 1.9]} s={[b.w - 2.5, 4, 0.2]} m={M.lobbyCool} shadow={false} />
    <Bx p={[0, 10.2, -2]} s={[b.w - 1.6, 0.4, b.d - 5.6]} m={M.darkMetal} />
    <Bx p={[0, 4.6, (b.d - 6) / 2 - 1.85]} s={[b.w - 2, 0.15, 0.1]} m={M.neonBlue} shadow={false} />
    <Sign text="VOLT ⚡" p={[0, 7.6, (b.d - 6) / 2 - 1.85]} w={9} h={2.4} o={{ color: "#e0f2ff", glow: "#2fa8ff", font: "Helvetica, Arial, sans-serif" }} k={2.2} />
    <ForSale p={[b.w / 2 - 1.5, 0, b.d / 2 - 0.5]} />
  </group>);
}
export function FastFood({ b }: P) {
  const M = mats();
  return (<group>
    <Pl p={[0, 0.33, 0]} s={[b.w - 1, b.d - 1]} m={M.asphalt} />
    <Bx p={[-1, 2.4, -2.5]} s={[b.w - 5, 4.8, b.d - 8]} m={M.red} />
    <Bx p={[-1, 5, -2.5]} s={[b.w - 4.6, 0.5, b.d - 7.6]} m={M.yellow} />
    <Bx p={[-1, 2, (b.d - 8) / 2 - 2.45]} s={[b.w - 7, 3, 0.2]} m={M.shopWindow} shadow={false} />
    <Sign text={up(b.name)} p={[-1, 6.2, (b.d - 8) / 2 - 2.4]} w={9} h={1.6} o={{ color: "#ffd166", glow: "#ff8a3d", font: "Helvetica, Arial, sans-serif" }} k={2.2} />
    <group position={[b.w / 2 - 1.5, 0, b.d / 2 - 1.5]}>
      <Cy p={[0, 5, 0]} r={0.25} h={10} m={M.darkMetal} seg={6} />
      <Cy p={[0, 10.8, 0]} r={1.8} h={0.6} m={M.yellow} seg={20} rot={[PI / 2, 0, 0]} />
      <Sign text="B" p={[0, 10.8, 0.32]} w={2.6} h={2.6} o={{ color: "#b3141c", w: 256, h: 256, font: "Helvetica, Arial" }} k={1.4} />
    </group>
    <ParkedCar p={[-4, 0.3, b.d / 2 - 2.5]} rot={PI / 2} color={carMat(b.seed)} />
    <ForSale p={[-b.w / 2 + 1.5, 0, b.d / 2 - 0.6]} />
  </group>);
}

export function Supermarket({ b }: P) {
  const M = mats();
  const w = b.w - 2, d = b.d - 7;
  return (<group>
    <Pl p={[0, 0.33, d / 2 - 0.5]} s={[w, 6.5]} m={M.asphalt} />
    <Bx p={[0, 4.2, -3]} s={[w, 8.4, d]} m={M.white} />
    <Bx p={[0, 8.6, -3]} s={[w + 0.4, 0.5, d + 0.4]} m={M.green} />
    <Bx p={[0, 2.4, d / 2 - 2.9]} s={[w - 6, 4, 0.2]} m={M.shopWindow} shadow={false} />
    <Bx p={[0, 4.8, d / 2 - 1.5]} s={[w - 4, 0.4, 3]} m={M.green} />
    <Sign text={up(b.name)} p={[0, 6.8, d / 2 - 2.85]} w={14} h={2.2} o={{ color: "#ffffff", glow: "#38f28a", font: "Helvetica, Arial, sans-serif" }} k={2.1} />
    {[-12, -8, -4, 4, 8, 12].map((x, i) => <ParkedCar key={x} p={[x, 0.33, d / 2 + 1.2]} color={carMat(b.seed + i)} />)}
    <ForSale p={[w / 2 - 0.8, 0, d / 2 + 2.6]} />
  </group>);
}

export function Mall({ b }: P) {
  const M = mats();
  const w = b.w - 2, d = b.d - 2;
  return (<group>
    <Bx p={[0, 6, 0]} s={[w, 12, d]} m={M.stone} />
    <Bx p={[0, 12.3, 0]} s={[w + 0.6, 0.6, d + 0.6]} m={M.concreteDark} />
    <Fc p={[0, 6, d / 2 - 0.4]} s={[w - 10, 10, 1]} style="glassBlue" seed={b.seed} />
    <Bx p={[0, 14.5, 0]} s={[12, 4.4, 12]} m={M.glassLight} />
    <Bx p={[0, 16.8, 0]} s={[12.4, 0.3, 12.4]} m={M.steel} />
    <Bx p={[0, 4.2, d / 2 + 2]} s={[16, 0.5, 4]} m={M.steel} />
    <Bx p={[0, 3.9, d / 2 + 2]} s={[15.4, 0.06, 3.6]} m={M.warmLight} shadow={false} />
    <Sign text={up(b.name)} p={[0, 9.6, d / 2 + 0.15]} w={16} h={2.6} o={{ color: "#fff6e0", glow: "#ffb020", font: "Georgia, serif" }} k={2} />
    {[-1, 1].map(s => <group key={s} position={[s * (w / 2 - 2.5), 0, d / 2 + 0.2]}>
      <Bx p={[0, 6.5, 0]} s={[1.8, 9, 0.3]} m={s < 0 ? M.neonPink : M.neonBlue} shadow={false} />
    </group>)}
    {[-10, -6, -2, 2, 6, 10].map((x, i) => <ParkedCar key={x} p={[x, 12.6, -d / 2 + 5]} color={carMat(b.seed + i)} />)}
    <ForSale p={[w / 2 - 1, 0, d / 2 + 1]} />
  </group>);
}

export function Dealership({ b }: P) {
  const M = mats();
  return (<group>
    <Pl p={[0, 0.33, 0]} s={[b.w - 1, b.d - 1]} m={M.plazaMarble} />
    <Bx p={[0, 3.5, -2.5]} s={[b.w - 2, 7, b.d - 7]} m={M.glassLight} />
    <Bx p={[0, 7.2, -2.5]} s={[b.w - 1.6, 0.4, b.d - 6.6]} m={M.steel} />
    <Bx p={[0, 0.4, -2.5]} s={[b.w - 2, 0.2, b.d - 7]} m={M.warmLight} shadow={false} />
    <ParkedCar p={[-3, 0.5, -3]} rot={0.6} color={carMat(1)} /><ParkedCar p={[3, 0.5, -2]} rot={-0.5} color={carMat(6)} />
    {[-5, 0, 5].map((x, i) => <ParkedCar key={x} p={[x, 0.33, b.d / 2 - 2.6]} rot={PI / 2} color={carMat(b.seed + i * 3)} />)}
    <Sign text="PRESTIGE AUTOS" p={[0, 8.4, (b.d - 7) / 2 - 2.4]} w={12} h={1.6} o={{ color: "#ffffff", glow: "#9fd3ff", font: "Helvetica, Arial, sans-serif" }} k={2} />
    <ForSale p={[-b.w / 2 + 1.5, 0, b.d / 2 - 0.6]} />
  </group>);
}
export function Garage({ b }: P) {
  const M = mats();
  return (<group>
    <Pl p={[0, 0.33, 0]} s={[b.w - 1, b.d - 1]} m={M.asphalt} />
    <Fc p={[0, 3.5, -2.5]} s={[b.w - 2, 7, b.d - 7]} style="industrial" seed={b.seed} />
    {[-4.5, 0, 4.5].map(x => <Bx key={x} p={[x, 2, (b.d - 7) / 2 - 2.45]} s={[3.6, 4, 0.1]} m={x === 0 ? M.lobby : M.metal} shadow={false} />)}
    <Sign text="GARAGE" p={[0, 5.6, (b.d - 7) / 2 - 2.4]} w={7} h={1.4} o={{ color: "#ffffff", bg: "#b3141c", font: "Helvetica, Arial" }} k={1.3} />
    <ParkedCar p={[-3, 0.33, b.d / 2 - 2.5]} rot={0.2} color={carMat(b.seed)} />
    <ForSale p={[b.w / 2 - 1.5, 0, b.d / 2 - 0.6]} />
  </group>);
}
export function GasStation({ b }: P) {
  const M = mats();
  return (<group>
    <Pl p={[0, 0.33, 0]} s={[b.w - 1, b.d - 1]} m={M.asphalt} />
    <Bx p={[0, 5.4, 1.5]} s={[12, 0.7, 8]} m={M.white} />
    <Bx p={[0, 5.4, 5.55]} s={[12, 0.6, 0.1]} m={M.neonGreen} shadow={false} />
    <Bx p={[0, 5.03, 1.5]} s={[11.6, 0.06, 7.6]} m={M.coolLight} shadow={false} />
    {[-4.5, 4.5].map(x => [-1.5, 4.5].map(z => <Cy key={`${x}${z}`} p={[x, 2.6, z]} r={0.25} h={5.2} m={M.white} seg={8} />))}
    {[-2.5, 2.5].map(x => <Bx key={x} p={[x, 0.9, 1.5]} s={[0.8, 1.8, 0.6]} m={M.green} />)}
    <Bx p={[0, 2, -5.5]} s={[10, 4, 4]} m={M.white} /><Bx p={[0, 1.8, -3.45]} s={[6, 2.6, 0.1]} m={M.shopWindow} shadow={false} />
    <group position={[b.w / 2 - 1.2, 0, b.d / 2 - 1.2]}><Bx p={[0, 3.5, 0]} s={[1.6, 7, 0.4]} m={M.darkMetal} /><Sign text="1,79" p={[0, 5.5, 0.22]} w={1.5} h={0.8} o={{ color: "#38f28a", w: 256, h: 128, font: "Helvetica" }} k={2} /><Sign text="1,92" p={[0, 4.4, 0.22]} w={1.5} h={0.8} o={{ color: "#38f28a", w: 256, h: 128, font: "Helvetica" }} k={2} /></group>
    <ForSale p={[-b.w / 2 + 1.5, 0, b.d / 2 - 0.6]} />
  </group>);
}

/* ==================== Bâtiments publics ==================== */
export function Hospital({ b }: P) {
  const M = mats(); const H = b.h;
  return (<group>
    <Fc p={[0, H / 2, -4]} s={[b.w - 12, H, 11]} style="whiteModern" seed={b.seed} />
    {[-1, 1].map(s => <Fc key={s} p={[s * (b.w / 2 - 4), H * 0.36, 0]} s={[8, H * 0.72, b.d - 4]} style="whiteModern" seed={b.seed + s} />)}
    <Parapet w={b.w - 12} d={11} y={H} m={M.white} />
    <Cy p={[0, H + 0.25, -4]} r={4} h={0.3} m={M.concreteDark} seg={24} />
    <Sign text="H" p={[0, H + 0.42, -4]} r={[-PI / 2, 0, 0]} w={4} h={4} o={{ color: "#ffffff", w: 256, h: 256, font: "Helvetica" }} k={1.2} />
    <group position={[0, H - 4, 1.6]}><Bx p={[0, 0, 0]} s={[4.5, 1.4, 0.3]} m={M.neonRed} /><Bx p={[0, 0, 0]} s={[1.4, 4.5, 0.3]} m={M.neonRed} /></group>
    <Bx p={[0, 4, 1.8]} s={[14, 0.5, 6]} m={M.white} />
    <Bx p={[0, 2, 1.55]} s={[10, 3.6, 0.2]} m={M.lobbyCool} shadow={false} />
    <Sign text="URGENCES" p={[0, 4.6, 4.85]} w={8} h={1.2} o={{ color: "#ff3b47", glow: "#ff3b47", font: "Helvetica, Arial" }} k={2.3} />
    <Sign text={up(b.name)} p={[0, H * 0.72 - 2, 1.4]} w={14} h={1.6} o={{ color: "#ffffff", glow: "#9fd3ff", font: "Helvetica, Arial" }} k={1.8} />
    {[-4, 0].map((x, i) => <group key={x} position={[x, 0.3, 8]}><Bx p={[0, 1.4, 0]} s={[2.2, 2.4, 5]} m={M.white} /><Bx p={[0, 1.6, 0]} s={[2.24, 0.3, 5.04]} m={M.red} /><Bx p={[0, 2.7, -0.5]} s={[1, 0.25, 0.4]} m={i ? M.neonBlue : M.neonRed} shadow={false} /></group>)}
  </group>);
}

export function FireStation({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 3;
  return (<group>
    <Pl p={[0, 0.33, d / 2 - 1]} s={[w, 4]} m={M.asphalt} />
    <Fc p={[-3, 5, -1.5]} s={[w - 8, 10, d - 3]} style="brick" seed={b.seed} />
    {[-11, -5.5, 0, 5.5].map(x => <group key={x}><Bx p={[x - 3 + 3, 2.6, (d - 3) / 2 - 1.45]} s={[4.4, 5, 0.12]} m={M.fireRed} shadow={false} /><Bx p={[x, 5.25, (d - 3) / 2 - 1.4]} s={[4.8, 0.3, 0.1]} m={M.white} shadow={false} /></group>)}
    <Fc p={[w / 2 - 3.5, 9, -2]} s={[5, 18, 5]} style="brick" seed={b.seed + 2} />
    <Bx p={[w / 2 - 3.5, 18.4, -2]} s={[5.6, 0.8, 5.6]} m={M.stone} />
    <Sign text="POMPIERS" p={[-3, 8, (d - 3) / 2 - 1.35]} w={10} h={1.6} o={{ color: "#ffffff", bg: "#b3141c", font: "Helvetica, Arial" }} k={1.3} />
    {[-5.5, 0].map(x => <group key={x} position={[x, 0.33, d / 2 - 0.5]}><Bx p={[0, 1.5, 0]} s={[2.5, 2.6, 7]} m={M.fireRed} /><Bx p={[0, 3, 1]} s={[0.8, 0.2, 0.4]} m={M.neonBlue} shadow={false} /><Bx p={[0, 3, -1.8]} s={[2.2, 0.15, 3.5]} m={M.steel} /></group>)}
  </group>);
}

export function Police({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 5;
  const bar = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (bar.current) bar.current.children.forEach((c, i) => { c.visible = Math.floor(clock.elapsedTime * 4 + i) % 2 === 0; }); });
  return (<group>
    <Fc p={[0, b.h / 2, -2]} s={[w, b.h, d]} style="office" seed={b.seed} />
    <Parapet w={w} d={d} y={b.h} m={M.concreteDark} />
    <Bx p={[0, 3.8, d / 2 - 0.2]} s={[10, 0.5, 4]} m={M.navy} />
    <Bx p={[0, 2, d / 2 - 1.95]} s={[7, 3.4, 0.2]} m={M.lobbyCool} shadow={false} />
    <Sign text="POLICE" p={[0, 5.4, d / 2 - 1.85]} w={8} h={1.8} o={{ color: "#ffffff", bg: "#162447", border: "#2fa8ff", font: "Helvetica, Arial" }} k={1.5} />
    {[-6, 6].map((x, i) => <group key={x} position={[x, 0.33, d / 2 + 1.4]} rotation={[0, PI / 2, 0]}>
      <Bx p={[0, 0.55, 0]} s={[1.8, 0.7, 4.2]} m={M.white} shadow={false} /><Bx p={[0, 0.58, 0]} s={[1.84, 0.25, 4.24]} m={M.navy} shadow={false} />
      <Bx p={[0, 1.15, -0.2]} s={[1.6, 0.55, 2.2]} m={M.glass} shadow={false} />
      <group ref={i === 0 ? bar : undefined}><Bx p={[-0.4, 1.5, -0.2]} s={[0.6, 0.18, 0.3]} m={M.neonBlue} shadow={false} /><Bx p={[0.4, 1.5, -0.2]} s={[0.6, 0.18, 0.3]} m={M.neonRed} shadow={false} /></group>
    </group>)}
  </group>);
}

export function School({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 2;
  return (<group>
    <Fc p={[-w / 4, 5, -d / 2 + 4]} s={[w / 2, 10, 7]} style="plaster" seed={b.seed} />
    <Fc p={[w / 4 + 1, 4, -d / 2 + 4]} s={[w / 2 - 2, 8, 7]} style="brick" seed={b.seed + 1} />
    <Gable p={[-w / 4, 10, -d / 2 + 4]} w={w / 2} d={7} h={2.4} m={M.roofTile} />
    <Pl p={[w / 4, 0.33, 3]} s={[w / 2 - 1, 8]} m={M.track} />
    <Bx p={[w / 4, 0.36, 3]} s={[w / 2 - 3, 0.02, 0.15]} m={M.markWhite} shadow={false} />
    <Sign text="ÉCOLE" p={[-w / 4, 7.8, -d / 2 + 7.55]} w={5} h={1.3} o={{ color: "#1d3d7a", bg: "#f3efe6", font: "Georgia, serif" }} k={1.1} />
    <Cy p={[-w / 2 + 2, 4, 5]} r={0.08} h={8} m={M.steel} seg={6} /><Bx p={[-w / 2 + 3, 7.2, 5]} s={[2, 1.3, 0.05]} m={M.blue} shadow={false} />
  </group>);
}
export function Gym({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 4;
  return (<group>
    <Fc p={[0, 5.5, -1.5]} s={[w, 11, d]} style="glassDark" seed={b.seed} />
    <Bx p={[0, 3, d / 2 - 1.4]} s={[w - 2, 5, 0.2]} m={M.lobbyCool} shadow={false} />
    {[-9, -6, -3, 0, 3, 6, 9].map(x => <Bx key={x} p={[x, 1, d / 2 - 2.3]} s={[0.9, 1.1, 2]} m={M.darkMetal} shadow={false} />)}
    <Bx p={[0, 11.3, -1.5]} s={[w + 0.4, 0.6, d + 0.4]} m={M.darkMetal} />
    <Sign text={up(b.name)} p={[0, 8.2, d / 2 - 1.35]} w={13} h={1.8} o={{ color: "#e9ffe9", glow: "#38f28a", font: "Helvetica, Arial" }} k={2.2} />
    <Pl p={[0, 11.65, -1.5]} s={[w - 4, d - 4]} m={M.green} />
    <ForSale p={[w / 2 - 1, 0, d / 2 + 1]} />
  </group>);
}

export function University({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 2;
  return (<group>
    <Pl p={[0, 0.33, 4]} s={[w - 2, d / 2]} m={M.grass} />
    <Pl p={[0, 0.35, 4]} s={[3, d / 2]} m={M.paving} />
    <Fc p={[0, 7, -d / 2 + 6]} s={[16, 14, 10]} style="stone" seed={b.seed} />
    <Colonnade x0={-6} x1={6} n={6} z={-d / 2 + 11.8} y={0.4} h={10} r={0.5} m={M.marble} capM={M.stone} />
    <Bx p={[0, 11, -d / 2 + 11.6]} s={[14, 1.2, 2.4]} m={M.stone} />
    <Pediment p={[0, 11.6, -d / 2 + 11.6]} w={14} h={2.6} depth={2.4} m={M.stone} />
    <Cy p={[0, 15.5, -d / 2 + 6]} r={4} h={3} m={M.stone} seg={24} />
    <Sp p={[0, 17, -d / 2 + 6]} s={[8, 7, 8]} m={M.copper} seg={24} />
    <Cy p={[0, 21, -d / 2 + 6]} r={0.4} h={1.6} m={M.gold} seg={8} />
    {[-1, 1].map(s => <Fc key={s} p={[s * (w / 2 - 3.5), 6, 0]} s={[7, 12, d - 6]} style="brick" seed={b.seed + s * 2} />)}
    {[-1, 1].map(s => <Gable key={s} p={[s * (w / 2 - 3.5), 12, 0]} w={7} d={d - 6} h={2.5} m={M.roofSlate} r={[0, PI / 2, 0]} />)}
    <Sign text="UNIVERSITÉ" p={[0, 11, -d / 2 + 12.85]} w={9} h={1} o={{ color: "#f5e6c0", glow: "#d4af37" }} k={1.4} />
  </group>);
}

export function CityHall({ b }: P) {
  const M = mats(); const w = b.w - 2;
  const clock = useRef<THREE.Group>(null);
  return (<group>
    <Pl p={[0, 0.33, 9]} s={[w, 14]} m={M.plazaMarble} />
    <Fountain p={[0, 0.35, 10]} r={3} />
    <Fc p={[0, 7.5, -6]} s={[w, 15, 14]} style="stone" seed={b.seed} />
    <Bx p={[0, 15.3, -6]} s={[w + 0.6, 0.6, 14.6]} m={M.stone} />
    <Gable p={[0, 15.6, -6]} w={w} d={14} h={4} m={M.roofSlate} />
    {/* beffroi */}
    <Fc p={[0, 12, 0.5]} s={[8, 24, 6]} style="stone" seed={b.seed + 4} />
    <Bx p={[0, 24.4, 0.5]} s={[8.6, 0.8, 6.6]} m={M.stone} />
    <Cy p={[0, 25.6, 0.5]} r={3.4} h={1.6} m={M.stone} seg={8} />
    <Cy p={[0, 29, 0.5]} r={3.2} rt={0.05} h={6} m={M.roofSlate} seg={4} rot={[0, PI / 4, 0]} />
    <group ref={clock} position={[0, 20.5, 3.55]}>
      <Cy p={[0, 0, 0]} r={2} h={0.2} m={M.warmLight} seg={24} rot={[PI / 2, 0, 0]} shadow={false} />
      <Bx p={[0, 0.6, 0.12]} s={[0.15, 1.3, 0.05]} m={M.rubber} shadow={false} /><Bx p={[0.4, 0, 0.12]} s={[0.9, 0.12, 0.05]} m={M.rubber} shadow={false} />
    </group>
    <Colonnade x0={-3} x1={3} n={4} z={4} y={0.3} h={8} r={0.45} m={M.marble} capM={M.stone} />
    <Bx p={[0, 8.6, 4]} s={[8.4, 0.8, 1.6]} m={M.stone} />
    <Sign text="HÔTEL DE VILLE" p={[0, 8.6, 4.85]} w={7.6} h={0.75} o={{ color: "#3a2a0a", font: "Georgia, serif" }} k={1} />
    {[-6, 0, 6].map((x, i) => <group key={x} position={[x, 0, 15]}><Cy p={[0, 5, 0]} r={0.09} h={10} m={M.steel} seg={6} /><Bx p={[0.9, 9.2, 0]} s={[1.8, 1.2, 0.04]} m={[M.navy, M.white, M.red][i]} shadow={false} /></group>)}
  </group>);
}

export function Library({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 3;
  return (<group>
    <Bx p={[0, 7, -1]} s={[w, 14, d]} m={M.stone} />
    <Bx p={[0, 6.5, d / 2 - 0.85]} s={[w - 4, 11, 0.3]} m={M.windowWarm} shadow={false} />
    {Array.from({ length: 9 }, (_, i) => -w / 2 + 2 + ((w - 4) * i) / 8).map(x => <Bx key={x} p={[x, 6.5, d / 2 - 0.5]} s={[0.5, 12, 0.5]} m={M.stone} />)}
    {[3, 6.5, 10].map(y => <Bx key={y} p={[0, y, d / 2 - 0.75]} s={[w - 4, 0.15, 0.2]} m={M.woodLight} shadow={false} />)}
    <Bx p={[0, 14.3, -1]} s={[w + 0.6, 0.6, d + 0.6]} m={M.stoneDark} />
    <Sign text="BIBLIOTHÈQUE" p={[0, 13.3, d / 2 - 0.2]} w={10} h={1.1} o={{ color: "#3a2a0a", font: "Georgia, serif" }} k={1} />
  </group>);
}

export function Courthouse({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 2;
  return (<group>
    {[0, 1, 2, 3].map(i => <Bx key={i} p={[0, 0.2 + i * 0.35, d / 2 - 0.3 - i * 0.55]} s={[16, 0.35, 1]} m={M.marble} />)}
    <Fc p={[0, 8, -2.5]} s={[w, 16, d - 5]} style="stone" seed={b.seed} />
    <Colonnade x0={-7} x1={7} n={6} z={d / 2 - 3} y={1.4} h={11} r={0.6} m={M.marble} capM={M.stone} />
    <Bx p={[0, 13, d / 2 - 3]} s={[16, 1.4, 3]} m={M.stone} />
    <Pediment p={[0, 13.7, d / 2 - 3]} w={16.4} h={3.2} depth={3} m={M.stone} />
    <Sign text="JUSTICE" p={[0, 13, d / 2 - 1.45]} w={7} h={1.1} o={{ color: "#3a2a0a", font: "Georgia, serif" }} k={1} />
    <Cy p={[0, 17.5, -2.5]} r={3.2} h={3} m={M.stone} seg={20} />
    <Sp p={[0, 19, -2.5]} s={[6.4, 5.6, 6.4]} m={M.copper} seg={20} />
  </group>);
}

export function Station({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 2;
  const arch = useMemo(() => { const g = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true, -PI / 2, PI); g.rotateX(-PI / 2); return g; }, []);
  return (<group>
    <Fc p={[0, 7, d / 2 - 5]} s={[w, 14, 9]} style="stone" seed={b.seed} />
    <Bx p={[0, 14.3, d / 2 - 5]} s={[w + 0.6, 0.6, 9.6]} m={M.stone} />
    <Cy p={[0, 9, d / 2 - 0.4]} r={5} h={0.3} m={M.windowWarm} seg={28} rot={[PI / 2, 0, 0]} shadow={false} />
    <Bx p={[0, 4.5, d / 2 - 0.45]} s={[10, 9, 0.3]} m={M.lobby} shadow={false} />
    <Fc p={[-w / 2 + 3, 11, d / 2 - 5]} s={[6, 22, 6]} style="stone" seed={b.seed + 1} />
    <Cy p={[-w / 2 + 3, 18, d / 2 - 1.9]} r={1.7} h={0.2} m={M.warmLight} seg={24} rot={[PI / 2, 0, 0]} shadow={false} />
    <Cy p={[-w / 2 + 3, 23.5, d / 2 - 5]} r={3.6} rt={0.05} h={4} m={M.roofSlate} seg={4} rot={[0, PI / 4, 0]} />
    <mesh geometry={arch} material={M.glassLight} position={[0, 4, -4]} scale={[w / 2 - 1, 9, d - 10]} />
    {Array.from({ length: 6 }, (_, i) => -4 - (d - 10) / 2 + i * ((d - 10) / 5)).map(z => <mesh key={z} geometry={arch} material={M.darkMetal} position={[0, 4, z]} scale={[w / 2 - 0.9, 9.1, 0.25]} />)}
    <Bx p={[0, 2, -4]} s={[w - 1, 4, d - 10]} m={M.stoneDark} />
    <Sign text="GARE CENTRALE" p={[0, 12.4, d / 2 - 0.35]} w={14} h={1.8} o={{ color: "#fff3d6", glow: "#ffc94a", font: "Georgia, serif" }} k={1.9} />
  </group>);
}

/* ==================== Loisirs ==================== */
export function Stadium({ b }: P) {
  const M = mats();
  const bowl = useMemo(() => {
    const pts = [new THREE.Vector2(11, 0.4), new THREE.Vector2(11.2, 1.5), new THREE.Vector2(16, 13), new THREE.Vector2(16.6, 13.4), new THREE.Vector2(16.8, 0)];
    return new THREE.LatheGeometry(pts, 48);
  }, []);
  const seats = useMemo(() => new THREE.LatheGeometry([new THREE.Vector2(11.25, 1.6), new THREE.Vector2(15.9, 12.9)], 48), []);
  const roof = useMemo(() => new THREE.LatheGeometry([new THREE.Vector2(16.8, 14.6), new THREE.Vector2(12.4, 15.6), new THREE.Vector2(12.4, 15.3), new THREE.Vector2(16.8, 14.2)], 48), []);
  const seatMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.7, side: THREE.DoubleSide }), []);
  const roofMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e9e7e2", roughness: 0.6, side: THREE.DoubleSide }), []);
  return (<group scale={[1, 1, 0.82]}>
    <mesh geometry={bowl} material={M.concrete} castShadow receiveShadow />
    <mesh geometry={seats} material={seatMat} receiveShadow />
    <mesh geometry={roof} material={roofMat} castShadow />
    <Cy p={[0, 0.45, 0]} r={11} h={0.1} m={M.pitch} seg={40} shadow={false} />
    <group scale={[1, 1, 1 / 0.82]}>
      <Pl p={[0, 0.52, 0]} s={[17, 10]} m={M.pitch} />
      <Bx p={[0, 0.54, 0]} s={[0.12, 0.02, 10]} m={M.markWhite} shadow={false} />
      <Bx p={[0, 0.54, 5]} s={[17, 0.02, 0.12]} m={M.markWhite} shadow={false} /><Bx p={[0, 0.54, -5]} s={[17, 0.02, 0.12]} m={M.markWhite} shadow={false} />
      <Bx p={[8.5, 0.54, 0]} s={[0.12, 0.02, 10]} m={M.markWhite} shadow={false} /><Bx p={[-8.5, 0.54, 0]} s={[0.12, 0.02, 10]} m={M.markWhite} shadow={false} />
    </group>
    {[[-14, -14], [14, -14], [-14, 14], [14, 14]].map(([x, z]) => <group key={`${x}${z}`} position={[x, 0, z]}>
      <Cy p={[0, 11, 0]} r={0.3} h={22} m={M.steel} seg={8} />
      <Bx p={[0, 22.4, 0]} s={[3, 1.6, 0.4]} r={[0.4, Math.atan2(-x, -z), 0]} m={M.whiteLight} />
    </group>)}
    <Sign text="STADE OLYMPIQUE" p={[0, 10.5, 16.95]} w={12} h={1.4} o={{ color: "#ffffff", glow: "#2fa8ff", font: "Helvetica, Arial" }} k={2} />
  </group>);
}

export function Cinema({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 4;
  return (<group>
    <Bx p={[0, 7, -1]} s={[w, 14, d]} m={M.burgundyDark} />
    <Bx p={[0, 14.3, -1]} s={[w + 0.5, 0.6, d + 0.5]} m={M.gold} />
    <Bx p={[0, 4.2, d / 2 + 1.4]} s={[w - 4, 1.6, 3]} m={M.darkMetal} />
    <Bx p={[0, 4.2, d / 2 + 2.95]} s={[w - 4, 1.5, 0.1]} m={M.bulbs} shadow={false} />
    <Sign text="CINÉMA" p={[0, 4.2, d / 2 + 3.05]} w={8} h={1.4} o={{ color: "#1a0005", font: "Helvetica, Arial" }} k={1} />
    <Sign text={up(b.name.replace("Cinéma ", ""))} p={[0, 9.5, d / 2 - 0.85]} w={13} h={3} o={{ color: "#fff3d6", glow: "#ff2a3d", border: "#ffc94a" }} k={2.3} />
    {[-9, -5, 5, 9].map((x, i) => <Bx key={x} p={[x, 1.9, d / 2 - 0.88]} s={[2.4, 3, 0.1]} m={[M.neonPurple, M.neonBlue, M.neonPink, M.neonGold][i]} shadow={false} />)}
    <Bx p={[0, 1.8, d / 2 - 0.9]} s={[5, 2.8, 0.1]} m={M.lobby} shadow={false} />
    <ForSale p={[w / 2 - 1, 0, d / 2 + 4.5]} />
  </group>);
}
export function Theater({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 2;
  return (<group>
    <Fc p={[0, 8, -1]} s={[w, 16, d - 2]} style="stone" seed={b.seed} />
    <Cy p={[0, 16.5, -1]} r={5} h={1} m={M.stone} seg={20} />
    <Sp p={[0, 17, -1]} s={[9, 5, 9]} m={M.copper} seg={20} />
    <Colonnade x0={-5} x1={5} n={4} z={d / 2 - 1.2} y={0.3} h={7} r={0.4} m={M.marble} capM={M.stone} />
    <Bx p={[0, 7.6, d / 2 - 1.2]} s={[11.5, 1, 1.4]} m={M.stone} />
    <Sign text="THÉÂTRE" p={[0, 9.8, d / 2]} w={8} h={2} o={{ color: "#ffe6e6", glow: "#ff2a3d" }} k={2.2} />
    <Bx p={[0, 3.5, d / 2 - 1.95]} s={[9, 6, 0.2]} m={M.lobby} shadow={false} />
    <ForSale p={[w / 2 - 1, 0, d / 2 + 0.8]} />
  </group>);
}
export function ConcertHall({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 2;
  return (<group>
    <Bx p={[0, 3, -1]} s={[w, 6, d - 2]} m={M.glass} />
    <Bx p={[0, 2.6, d / 2 - 1.95]} s={[w - 2, 4.6, 0.2]} m={M.lobbyCool} shadow={false} />
    {[[-3, 0.0, 1], [1.5, -2.5, 0.85], [5, -4.5, 0.7]].map(([x, z, s], i) => <Sp key={i} p={[x as number - 2, 5.5, z as number]} s={[8 * (s as number), 12 * (s as number), 10 * (s as number)]} m={M.white} seg={24} />)}
    <Bx p={[0, 0.8, d / 2 - 1.7]} s={[w - 1, 0.1, 0.1]} m={M.neonPurple} shadow={false} />
    <Sign text={up(b.name)} p={[0, 7.6, d / 2 - 1.6]} w={8} h={1.8} o={{ color: "#f3e8ff", glow: "#b77dff", font: "Helvetica, Arial" }} k={2.3} />
    <ForSale p={[w / 2 - 1, 0, d / 2 + 0.8]} />
  </group>);
}

export function Museum({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 2;
  return (<group>
    <Pl p={[0, 0.33, 0]} s={[w, d]} m={M.plazaMarble} />
    <Bx p={[-4, 6, -2]} s={[w - 10, 12, d - 4]} m={M.white} />
    {[2, 5, 8].map(y => <Bx key={y} p={[-4, y, (d - 4) / 2 - 1.95]} s={[w - 10, 0.12, 0.1]} m={M.stoneDark} shadow={false} />)}
    <Bx p={[w / 2 - 5, 5, 0]} s={[8, 10, 8]} m={M.glassLight} />
    <Bx p={[w / 2 - 5, 0.8, 0]} s={[7.8, 1.2, 7.8]} m={M.warmLight} shadow={false} />
    <Sign text="MUSÉE D'ART MODERNE" p={[-4, 10.2, (d - 4) / 2 - 1.9]} w={14} h={1.3} o={{ color: "#111111", font: "Helvetica, Arial" }} k={1} />
    <group position={[-w / 2 + 3, 0.3, d / 2 - 2]}><Bx p={[0, 0.5, 0]} s={[1.4, 1, 1.4]} m={M.stoneDark} /><mesh geometry={cachedGeo("torusknot", () => new THREE.TorusKnotGeometry(0.9, 0.25, 64, 8))} material={M.gold} position={[0, 2.4, 0]} castShadow /></group>
  </group>);
}

export function Church({ b }: P) {
  const M = mats(); const d = b.d - 2;
  return (<group rotation={[0, PI / 2, 0]}>
    <Bx p={[0, 6, 0]} s={[d * 0.65, 12, 9]} m={M.stone} />
    <Gable p={[0, 12, 0]} w={d * 0.65} d={9} h={5} m={M.roofSlate} />
    <Bx p={[d * 0.33 + 2, 9, 0]} s={[4.4, 18, 4.4]} m={M.stone} />
    <Cy p={[d * 0.33 + 2, 23, 0]} r={2.8} rt={0.02} h={10} m={M.roofSlate} seg={8} />
    <Cy p={[d * 0.33 + 4.25, 13, 0]} r={1.3} h={0.2} m={M.neonPurple} seg={20} rot={[0, 0, PI / 2]} shadow={false} />
    <Cy p={[-d * 0.32, 6, 0]} r={4.4} h={12} m={M.stone} seg={16} />
    {[-6, -2, 2, 6].map(x => [-4.55, 4.55].map(z => <Bx key={`${x}${z}`} p={[x, 6, z]} s={[1, 4.5, 0.1]} m={M.windowWarm} shadow={false} />))}
  </group>);
}

export function Pool({ b }: P) {
  const M = mats(); const detail = useDetail();
  const arch = useMemo(() => { const g = new THREE.CylinderGeometry(1, 1, 1, 28, 1, false, -PI / 2, PI); g.rotateX(-PI / 2); g.rotateY(PI / 2); return g; }, []);
  return (<group>
    <Pl p={[0, 0.33, 0]} s={[b.w - 1, b.d - 1]} m={M.plazaMarble} />
    <Bx p={[0, 3, -9]} s={[30, 6, 14]} m={M.white} />
    <mesh geometry={arch} material={M.glassLight} position={[0, 6, -9]} scale={[30, 6, 7]} />
    <Bx p={[0, 3, -1.9]} s={[26, 4.4, 0.2]} m={M.lobbyCool} shadow={false} />
    <Sign text="CENTRE AQUATIQUE" p={[0, 5.4, -1.85]} w={12} h={1.3} o={{ color: "#e0fbff", glow: "#2bb6d6", font: "Helvetica, Arial" }} k={2} />
    <Bx p={[0, 0.4, 7]} s={[24, 0.1, 10]} m={M.pool} shadow={false} />
    {detail && [-10, -6, 6, 10].map(x => <group key={x} position={[x, 0.3, 13.5]}><Cy p={[0, 1.2, 0]} r={0.05} h={2.4} m={M.white} seg={4} /><Cy p={[0, 2.4, 0]} r={1.3} rt={0.02} h={0.5} m={M.awningBlue} seg={8} /><Bx p={[0, 0.3, 1.3]} s={[0.7, 0.2, 1.8]} m={M.white} shadow={false} /></group>)}
    <group position={[11.5, 0.3, 7]}><Bx p={[0, 2.5, 0]} s={[1, 5, 1]} m={M.white} /><Bx p={[-1.2, 5, 0]} s={[3, 0.2, 0.8]} m={M.white} /></group>
  </group>);
}

export function Park({ b }: P) {
  const M = mats(); const detail = useDetail();
  const w = b.w + 4, d = b.d + 4;
  return (<group>
    <Pl p={[0, 0.32, 0]} s={[w, d]} m={M.grass} />
    <Pl p={[0, 0.34, 0]} s={[3, d]} m={M.paving} /><Pl p={[0, 0.34, 0]} s={[w, 3]} m={M.paving} />
    <Cy p={[0, 0.35, 0]} r={6} h={0.06} m={M.paving} seg={32} shadow={false} />
    <Cy p={[9, 0.33, 9]} r={5.5} h={0.12} m={M.water} seg={32} shadow={false} />
    <Fountain p={[0, 0.35, 0]} r={2.6} />
    {detail && <group position={[-9, 0.3, -9]}>
      <Cy p={[0, 0.2, 0]} r={3} h={0.4} m={M.stone} seg={8} />
      {Array.from({ length: 8 }, (_, i) => <Cy key={i} p={[Math.cos((i * PI) / 4) * 2.6, 1.8, Math.sin((i * PI) / 4) * 2.6]} r={0.12} h={3} m={M.white} seg={6} />)}
      <Cy p={[0, 4, 0]} r={3.4} rt={0.05} h={1.8} m={M.copper} seg={8} />
    </group>}
    <group position={[-9, 0.3, 9]}><Bx p={[0, 0.8, 0]} s={[1.5, 1.6, 1.5]} m={M.stone} /><Sp p={[0, 2.6, 0]} s={[1, 2, 1]} m={M.copper} seg={10} /></group>
  </group>);
}

/* Grande roue, montagnes russes, carrousel, tour de chute */
export function AmusementPark({ b }: P) {
  const M = mats(); const high = useHigh();
  const wheel = useRef<THREE.Group>(null), carousel = useRef<THREE.Group>(null), drop = useRef<THREE.Group>(null), coaster = useRef<THREE.Group>(null);
  const curve = useMemo(() => {
    const pts = [[-40, 4, 18], [-20, 14, 26], [0, 4, 26], [18, 20, 22], [36, 6, 18], [42, 10, 0], [36, 18, -14], [18, 5, -20], [0, 12, -10], [-18, 4, -12], [-36, 9, -2]].map(p => new THREE.Vector3(p[0], p[1], p[2]));
    return new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.4);
  }, []);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 240, 0.35, 6, true), [curve]);
  const supports = useMemo(() => Array.from({ length: 34 }, (_, i) => curve.getPointAt(i / 34)), [curve]);
  const wheelLights = useMemo(() => Array.from({ length: 24 }, (_, i) => [Math.cos((i / 24) * PI * 2) * 15, Math.sin((i / 24) * PI * 2) * 15, 0] as V3), []);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (wheel.current) { wheel.current.rotation.z += dt * 0.12; wheel.current.children.forEach(c => { if (c.userData.cab) c.rotation.z = -wheel.current!.rotation.z; }); }
    if (carousel.current) carousel.current.rotation.y += dt * 0.6;
    if (drop.current) drop.current.position.y = 4 + Math.abs(Math.sin(t * 0.4)) ** 0.5 * 26;
    if (coaster.current) { const u = (t * 0.06) % 1; const p = curve.getPointAt(u), q = curve.getPointAt((u + 0.003) % 1); coaster.current.position.copy(p); coaster.current.lookAt(q); }
  });
  return (<group>
    <Pl p={[0, 0.06, 0]} s={[b.w, b.d]} m={M.paving} />
    {/* grande roue */}
    <group position={[-28, 18, -16]}>
      <Bx p={[-2.2, -9, 0]} s={[0.6, 18.5, 0.6]} r={[0, 0, 0.18]} m={M.steel} /><Bx p={[2.2, -9, 0]} s={[0.6, 18.5, 0.6]} r={[0, 0, -0.18]} m={M.steel} />
      <group ref={wheel}>
        <mesh geometry={cachedGeo("wheelrim", () => new THREE.TorusGeometry(15, 0.3, 6, 48))} material={M.steel} />
        {Array.from({ length: 12 }, (_, i) => <Bx key={i} p={[0, 0, 0]} s={[30, 0.15, 0.15]} r={[0, 0, (i * PI) / 12]} m={M.steel} shadow={false} />)}
        {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * PI * 2; return <group key={`c${i}`} position={[Math.cos(a) * 15, Math.sin(a) * 15, 0]} userData={{ cab: true }}><Bx p={[0, -1.2, 0]} s={[1.6, 1.8, 1.6]} m={[M.red, M.yellow, M.blue, M.green][i % 4]} /></group>; })}
        {high && <Instances geo={unitSphere(6)} mat={M.bulbs} items={wheelLights.map(p => ({ p, s: [0.5, 0.5, 0.5] as V3 }))} />}
      </group>
    </group>
    {/* montagnes russes */}
    <mesh geometry={tube} material={M.red} castShadow />
    {supports.map((p, i) => <Cy key={i} p={[p.x, p.y / 2, p.z]} r={0.18} h={p.y} m={M.steel} seg={5} shadow={false} />)}
    <group ref={coaster}><Bx p={[0, 0.8, 0]} s={[1.4, 0.9, 5]} m={M.yellow} shadow={false} /></group>
    {/* carrousel */}
    <group position={[20, 0, -4]}>
      <Cy p={[0, 0.4, 0]} r={7} h={0.8} m={M.gold} seg={24} />
      <Cy p={[0, 7, 0]} r={7.5} rt={0.05} h={3} m={M.awningRed} seg={24} />
      <group ref={carousel}>{Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * PI * 2; return <group key={i} position={[Math.cos(a) * 5, 0, Math.sin(a) * 5]}><Cy p={[0, 3.2, 0]} r={0.06} h={5} m={M.gold} seg={5} shadow={false} /><Bx p={[0, 2, 0]} s={[0.5, 1, 1.4]} m={[M.white, M.wood][i % 2]} shadow={false} /></group>; })}<Cy p={[0, 3.2, 0]} r={1.2} h={5.6} m={M.burgundy} seg={12} /></group>
      <Cy p={[0, 5.6, 0]} r={7.5} h={0.3} m={M.bulbs} seg={24} shadow={false} />
    </group>
    {/* tour de chute */}
    <group position={[38, 0, -24]}>
      <Cy p={[0, 18, 0]} r={1.2} h={36} m={M.steel} seg={10} />
      <Cy p={[0, 36.5, 0]} r={1.6} h={1} m={M.neonPink} seg={10} />
      <group ref={drop}><Cy p={[0, 0, 0]} r={3} h={1.4} m={M.purple} seg={16} /></group>
    </group>
    {/* chapiteaux */}
    {[[-6, 22, M.awningRed], [6, 24, M.awningBlue], [-40, -28, M.awningGreen]].map(([x, z, m], i) => <group key={i} position={[x as number, 0, z as number]}><Cy p={[0, 1.5, 0]} r={3.4} h={3} m={M.cream} seg={12} /><Cy p={[0, 4.6, 0]} r={3.8} rt={0.02} h={3.2} m={m as THREE.Material} seg={12} /></group>)}
    {/* portail */}
    <group position={[0, 0, b.d / 2 - 2]}>
      <Bx p={[-7, 4, 0]} s={[1.2, 8, 1.2]} m={M.purple} /><Bx p={[7, 4, 0]} s={[1.2, 8, 1.2]} m={M.purple} />
      <Bx p={[0, 8.6, 0]} s={[16, 2.2, 0.8]} m={M.purple} />
      <Sign text="LUMIÈRE LAND" p={[0, 8.6, 0.45]} w={15} h={2.1} o={{ color: "#fff3d6", glow: "#ff4fb3" }} k={2.4} />
    </group>
  </group>);
}

/* Circuit automobile avec voitures de course */
export function Circuit({ b }: P) {
  const M = mats();
  const cars = useRef<THREE.Group>(null);
  const curve = useMemo(() => {
    const W = b.w / 2 - 6, D = b.d / 2 - 6;
    const pts = [[-W, 0, -D * 0.2], [-W * 0.7, 0, -D], [0, 0, -D * 0.85], [W * 0.6, 0, -D], [W, 0, -D * 0.3], [W * 0.9, 0, D * 0.6], [W * 0.4, 0, D], [0, 0, D * 0.2], [-W * 0.4, 0, D], [-W * 0.9, 0, D * 0.7]].map(p => new THREE.Vector3(p[0], p[1], p[2]));
    return new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.5);
  }, [b.w, b.d]);
  const ribbon = useMemo(() => {
    const N = 300, hw = 4.5; const pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = curve.getPointAt(u % 1), t = curve.getTangentAt(u % 1); const n = new THREE.Vector3(-t.z, 0, t.x).normalize();
      pos.push(p.x + n.x * hw, 0.12, p.z + n.z * hw, p.x - n.x * hw, 0.12, p.z - n.z * hw);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }, [curve]);
  const trackMat = useMemo(() => { const m = mats().road.clone(); m.side = THREE.DoubleSide; return m; }, []);
  useFrame(({ clock }) => {
    cars.current?.children.forEach((c, i) => { const u = (clock.elapsedTime * (0.035 + i * 0.003) + i * 0.09) % 1; const p = curve.getPointAt(u), q = curve.getPointAt((u + 0.002) % 1); c.position.set(p.x, 0.15, p.z); c.lookAt(q.x, 0.15, q.z); });
  });
  return (<group>
    <Pl p={[0, 0.05, 0]} s={[b.w + 6, b.d + 6]} m={M.grass} />
    <mesh geometry={ribbon} material={trackMat} receiveShadow />
    <group ref={cars}>{[M.red, M.blue, M.yellow, M.green, M.white].map((m, i) => <group key={i}><Bx p={[0, 0.4, 0]} s={[1.6, 0.5, 4]} m={m} shadow={false} /><Bx p={[0, 0.5, -2.1]} s={[2, 0.12, 0.6]} m={M.rubber} shadow={false} /></group>)}</group>
    <group position={[0, 0, -b.d / 2 + 2]}>
      <Bx p={[0, 3, -2]} s={[40, 6, 6]} m={M.concrete} />
      {[0, 1, 2, 3].map(i => <Bx key={i} p={[0, 0.8 + i * 1.3, 1.5 + i * 0.9]} s={[40, 0.6, 1.6]} m={i % 2 ? M.red : M.white} />)}
      <Bx p={[0, 8, 2]} s={[42, 0.4, 9]} m={M.steel} />
      <Sign text="CIRCUIT GRAND PRIX" p={[0, 9.4, 6.5]} w={16} h={2} o={{ color: "#ffffff", glow: "#ff3b47", font: "Helvetica, Arial" }} k={2} />
    </group>
  </group>);
}

/* ==================== Industrie ==================== */
function Smoke({ p, s = 1 }: { p: V3; s?: number }) {
  const ref = useRef<THREE.Group>(null);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#9a9a9a", transparent: true, opacity: 0.35, roughness: 1, depthWrite: false }), []);
  const high = useDetail();
  useFrame((_, dt) => { ref.current?.children.forEach((c, i) => { c.position.y += dt * (2 + i * 0.2) * s; c.position.x += dt * 0.8; const k = c.position.y / (14 * s); c.scale.setScalar(s * (1 + k * 3)); if (c.position.y > 14 * s) { c.position.set(0, 0, 0); } }); });
  if (!high) return null;
  return <group ref={ref} position={p}>{[0, 1, 2, 3, 4].map(i => <mesh key={i} geometry={unitSphere(8)} material={mat} position={[i * 0.6, i * 2.8 * s, 0]} />)}</group>;
}

export function Factory({ b }: P) {
  const M = mats(); const w = b.w - 4, d = b.d - 6;
  const n = Math.floor(w / 8);
  return (<group>
    <Pl p={[0, 0.06, 0]} s={[b.w + 4, b.d + 4]} m={M.asphalt} />
    <Fc p={[0, 5, -2]} s={[w, 10, d]} style="industrial" seed={b.seed} />
    {Array.from({ length: n }, (_, i) => -w / 2 + 4 + i * 8).map(x => <group key={x}>
      <Bx p={[x, 12, -2]} s={[8, 0.3, d]} r={[0, 0, 0.45]} m={M.metal} />
      <Bx p={[x + 3.6, 11.6, -2]} s={[0.2, 3.4, d]} m={M.glassLight} shadow={false} />
    </group>)}
    {[-w / 2 + 4, -w / 2 + 9].map((x, i) => <group key={x} position={[x, 0, d / 2 + 0.5]}>
      <Cy p={[0, 14, 0]} r={1.3} rt={0.45} h={28} m={i ? M.concrete : M.red} seg={12} />
      <Cy p={[0, 21, 0]} r={1.05} h={2} m={M.white} seg={12} shadow={false} />
      <Smoke p={[0, 28.5, 0]} s={1.2} />
    </group>)}
    {[w / 2 - 5, w / 2 - 10].map(x => <Cy key={x} p={[x, 7, d / 2 + 3]} r={2.2} h={14} m={M.steel} seg={16} />)}
    {[-6, 0, 6].map((x, i) => <Bx key={x} p={[x, 2.2, d / 2 - 1.95]} s={[4, 4.4, 0.1]} m={i === 1 ? M.lobbyCool : M.darkMetal} shadow={false} />)}
    <Sign text={up(b.name)} p={[0, 8.4, d / 2 - 1.9]} w={14} h={1.6} o={{ color: "#ffffff", bg: "#1f2937", font: "Helvetica, Arial" }} k={1.2} />
    <ForSale p={[w / 2, 0, d / 2 + 6]} />
  </group>);
}

function Truck({ p, rot = 0, m }: { p: V3; rot?: number; m: THREE.Material }) {
  const M = mats();
  return (<group position={p} rotation={[0, rot, 0]}>
    <Bx p={[0, 2, -1.5]} s={[2.5, 3, 9]} m={m} shadow={false} />
    <Bx p={[0, 1.4, 4]} s={[2.5, 2.4, 2.4]} m={M.white} shadow={false} />
    <Bx p={[0, 1.8, 5.22]} s={[2.2, 1, 0.05]} m={M.glass} shadow={false} />
  </group>);
}

export function Warehouse({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 6;
  return (<group>
    <Pl p={[0, 0.06, 2]} s={[b.w + 2, b.d + 2]} m={M.asphalt} />
    <Fc p={[0, b.h / 2, -2]} s={[w, b.h, d]} style="industrial" seed={b.seed} />
    <Bx p={[0, b.h + 0.2, -2]} s={[w + 0.3, 0.4, d + 0.3]} m={M.metal} />
    {Array.from({ length: Math.floor(w / 6) }, (_, i) => -w / 2 + 3 + i * 6).map(x => <group key={x}><Bx p={[x, 2.2, d / 2 - 1.95]} s={[4, 4.2, 0.1]} m={M.darkMetal} shadow={false} /><Bx p={[x, 4.6, d / 2 - 1.5]} s={[4.6, 0.25, 1]} m={M.metal} shadow={false} /><Bx p={[x, 4.4, d / 2 - 1.9]} s={[0.4, 0.15, 0.1]} m={M.amberLight} shadow={false} /></group>)}
    <Sign text={up(b.name)} p={[0, b.h - 2, d / 2 - 1.9]} w={14} h={1.8} o={{ color: "#ffffff", bg: "#1d3d7a", font: "Helvetica, Arial" }} k={1.2} />
    {[-9, 3].map((x, i) => <Truck key={x} p={[x, 0.06, d / 2 + 4]} m={i ? M.red : M.blue} />)}
    <ForSale p={[w / 2, 0, d / 2 + 6]} />
  </group>);
}

export function Logistics({ b }: P) {
  const M = mats();
  const crane = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (crane.current) crane.current.position.x = Math.sin(clock.elapsedTime * 0.2) * (b.w / 2 - 10); });
  const containers = useMemo(() => {
    const out: { p: V3; c: number }[] = []; const R = rng(b.seed);
    for (let row = 0; row < 4; row++) for (let i = 0; i < Math.floor((b.w - 14) / 7); i++) { const h = 1 + Math.floor(R() * 3); for (let k = 0; k < h; k++) out.push({ p: [-b.w / 2 + 8 + i * 7, 1.3 + k * 2.6, -b.d / 2 + 8 + row * 3], c: Math.floor(R() * 6) }); }
    return out;
  }, [b.seed, b.w, b.d]);
  const pal = useMemo(() => ["#b3141c", "#1d4ed8", "#0f766e", "#d97706", "#6b7280", "#7c2d12"].map(c => new THREE.Color(c)), []);
  const cm = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.3 }), []);
  return (<group>
    <Pl p={[0, 0.06, 0]} s={[b.w + 4, b.d + 4]} m={M.asphalt} />
    <Instances geo={unitBox()} mat={cm} shadow items={containers.map(c => ({ p: c.p, s: [6, 2.5, 2.5] as V3 }))} color={(i) => pal[containers[i].c]} />
    <group ref={crane}>
      <Bx p={[0, 10, -b.d / 2 + 12.5]} s={[1, 20, 1]} m={M.yellow} />
      <Bx p={[0, 20, -b.d / 2 + 12.5]} s={[1.2, 1.4, 20]} m={M.yellow} />
      <Bx p={[0, 10, -b.d / 2 + 2]} s={[1, 20, 1]} m={M.yellow} />
    </group>
    <Fc p={[b.w / 2 - 9, 4, b.d / 2 - 8]} s={[14, 8, 10]} style="glassDark" seed={b.seed} />
    <Sign text={up(b.name)} p={[b.w / 2 - 9, 6.8, b.d / 2 - 2.9]} w={12} h={1.4} o={{ color: "#ffffff", glow: "#ffb020", font: "Helvetica, Arial" }} k={1.9} />
    {[-14, -6, 2].map((x, i) => <Truck key={x} p={[x, 0.06, b.d / 2 - 6]} rot={PI / 2} m={[M.red, M.blue, M.green][i]} />)}
    {b.kind === "buyable" && <ForSale p={[-b.w / 2 + 2, 0, b.d / 2]} />}
  </group>);
}

export function PowerPlant({ b }: P) {
  const M = mats();
  const tower = useMemo(() => new THREE.LatheGeometry([new THREE.Vector2(10, 0), new THREE.Vector2(7.4, 12), new THREE.Vector2(6.2, 22), new THREE.Vector2(6.8, 30)], 32), []);
  return (<group>
    <Pl p={[0, 0.06, 0]} s={[b.w + 4, b.d + 4]} m={M.asphalt} />
    {[-14, 10].map(x => <group key={x} position={[x, 0, -8]}><mesh geometry={tower} material={M.concreteLight} castShadow receiveShadow /><Smoke p={[0, 31, 0]} s={2.6} /></group>)}
    <Fc p={[4, 6, 14]} s={[34, 12, 12]} style="industrial" seed={b.seed} />
    <Cy p={[-20, 22, 14]} r={1.8} rt={0.6} h={44} m={M.concrete} seg={12} />
    <Sp p={[-20, 44.5, 14]} r={0.5} m={M.aviation} seg={8} />
    {[0, 6, 12].map(x => <Bx key={x} p={[x, 1.8, 24]} s={[3, 3.6, 3]} m={M.metal} />)}
    <Sign text="CENTRALE ÉLECTRIQUE" p={[4, 9.5, 20.1]} w={16} h={1.6} o={{ color: "#ffffff", glow: "#ffd166", font: "Helvetica, Arial" }} k={1.7} />
  </group>);
}

export function Construction({ b }: P) {
  const M = mats(); const detail = useDetail();
  const jib = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (jib.current) jib.current.rotation.y = Math.sin(clock.elapsedTime * 0.12) * 1.6; });
  const built = 9, frame = 6, fh = 3.6, w = 18, d = 16;
  return (<group>
    <Pl p={[0, 0.33, 0]} s={[b.w, b.d]} m={M.sand} />
    <Fc p={[0, (built * fh) / 2, -2]} s={[w, built * fh, d]} style="glassBlue" seed={b.seed} />
    <Bx p={[0, built * fh + (frame * fh) / 2, -2]} s={[5, frame * fh, 5]} m={M.concrete} />
    {Array.from({ length: frame }, (_, i) => built * fh + (i + 1) * fh).map(y => <Bx key={y} p={[0, y, -2]} s={[w, 0.4, d]} m={M.concreteLight} />)}
    {[-1, 1].map(sx => [-1, 1].map(sz => <Bx key={`${sx}${sz}`} p={[sx * (w / 2 - 0.4), built * fh + (frame * fh) / 2, -2 + sz * (d / 2 - 0.4)]} s={[0.6, frame * fh, 0.6]} m={M.concrete} />))}
    {/* grue à tour */}
    <group position={[12, 0, 10]}>
      <Bx p={[0, 32, 0]} s={[1.6, 64, 1.6]} m={M.yellow} />
      <group ref={jib} position={[0, 64, 0]}>
        <Bx p={[-10, 0.8, 0]} s={[44, 1.2, 1.2]} m={M.yellow} />
        <Bx p={[9, -0.4, 0]} s={[4, 2.4, 2.4]} m={M.concreteDark} />
        <Bx p={[0, 2.5, 0]} s={[2, 3, 2]} m={M.yellow} />
        <Cy p={[-26, -8, 0]} r={0.04} h={16} m={M.darkMetal} seg={4} shadow={false} />
        <Bx p={[-26, -16.4, 0]} s={[3, 0.6, 1]} m={M.wood} shadow={false} />
        <Sp p={[-32, 1.6, 0]} r={0.3} m={M.aviation} seg={6} />
      </group>
    </group>
    {detail && <><Bx p={[-12, 1.5, 12]} s={[4, 2, 6]} m={M.yellow} /><Bx p={[-12, 3, 14]} s={[0.6, 0.6, 5]} r={[0.6, 0, 0]} m={M.yellow} /><Bx p={[-4, 0.8, 13]} s={[6, 1.2, 3]} m={M.woodLight} /></>}
    <Bx p={[0, 1.2, b.d / 2]} s={[b.w, 2.4, 0.1]} m={M.white} shadow={false} />
    <Sign text="FUTURE TOUR ZÉNITH" p={[0, 1.3, b.d / 2 + 0.1]} w={12} h={1.6} o={{ color: "#1d3d7a", bg: "#ffffff", font: "Helvetica, Arial", sub: "Bientôt : appartements & bureaux", subColor: "#b3141c" }} k={1.1} />
    <ForSale p={[-b.w / 2 + 2, 0, b.d / 2 + 1.5]} />
  </group>);
}

export function DataCenter({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 3;
  return (<group>
    <Bx p={[0, 5, -1]} s={[w, 10, d]} m={M.darkMetal} />
    {[2.5, 5, 7.5].map(y => <Bx key={y} p={[0, y, d / 2 - 0.95]} s={[w - 2, 0.15, 0.1]} m={M.neonBlue} shadow={false} />)}
    {Array.from({ length: 6 }, (_, i) => -w / 2 + 4 + i * ((w - 8) / 5)).map(x => <Bx key={x} p={[x, 11, -1]} s={[3, 2, 3]} m={M.metal} />)}
    <Sign text="NEXUS" p={[-w / 2 + 6, 8.6, d / 2 - 0.9]} w={7} h={1.6} o={{ color: "#e0f2ff", glow: "#2fa8ff", font: "Helvetica, Arial" }} k={2.2} />
    <ForSale p={[w / 2 - 1, 0, d / 2 + 1]} />
  </group>);
}
export function Parking({ b }: P) {
  const M = mats(); const w = b.w - 2, d = b.d - 2;
  return (<group>
    {[0, 1, 2, 3].map(l => <group key={l}>
      <Bx p={[0, l * 3 + 0.2, 0]} s={[w, 0.4, d]} m={M.concrete} />
      <Bx p={[0, l * 3 + 1, d / 2 - 0.1]} s={[w, 1.2, 0.2]} m={M.concreteLight} shadow={false} />
      {l > 0 && Array.from({ length: 6 }, (_, i) => <ParkedCar key={i} p={[-w / 2 + 3 + i * 5.6, l * 3 + 0.4, -1]} color={carMat(l * 7 + i + b.seed)} />)}
    </group>)}
    {[-1, 1].map(sx => [-1, 1].map(sz => <Bx key={`${sx}${sz}`} p={[sx * (w / 2 - 0.5), 6, sz * (d / 2 - 0.5)]} s={[0.8, 12, 0.8]} m={M.concrete} />))}
    <group position={[w / 2 - 1, 0, d / 2 + 0.5]}><Bx p={[0, 4, 0]} s={[0.3, 8, 0.3]} m={M.darkMetal} /><Sign text="P" p={[0, 8, 0.2]} w={2.2} h={2.2} o={{ color: "#ffffff", bg: "#1d4ed8", w: 256, h: 256, font: "Helvetica, Arial" }} k={1.3} /></group>
    <ForSale p={[-w / 2 + 1, 0, d / 2 + 1]} />
  </group>);
}

export function TvTower({ b }: P) {
  const M = mats();
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (ring.current) ring.current.rotation.y = clock.elapsedTime * 0.3; });
  return (<group>
    <Cy p={[0, 50, 0]} r={2.6} rt={0.55} h={100} m={M.concreteLight} seg={20} />
    <Cy p={[0, 1.5, 0]} r={7} h={3} m={M.concrete} seg={20} />
    <Sp p={[0, 90, 0]} s={[13, 9, 13]} m={M.glass} seg={24} />
    <mesh ref={ring} geometry={cachedGeo("tvring", () => new THREE.TorusGeometry(6.8, 0.25, 6, 40))} material={M.neonGold} position={[0, 90, 0]} rotation={[PI / 2, 0, 0]} />
    <Cy p={[0, 100, 0]} r={2} h={4} m={M.concreteLight} seg={16} />
    <Cy p={[0, 115, 0]} r={0.35} rt={0.04} h={26} m={M.steel} seg={8} />
    {[105, 116, 127].map(y => <Sp key={y} p={[0, y, 0]} r={0.5} m={M.aviation} seg={8} />)}
  </group>);
}

export function WindFarm({ b }: P) {
  const M = mats();
  const rotors = useRef<(THREE.Group | null)[]>([]);
  useFrame((_, dt) => rotors.current.forEach((r, i) => { if (r) r.rotation.z += dt * (0.8 + (i % 3) * 0.15); }));
  const xs = Array.from({ length: 8 }, (_, i) => -b.w / 2 + 15 + i * ((b.w - 30) / 7));
  return (<group>
    {xs.map((x, i) => <group key={x} position={[x, 0, (i % 2) * 18 - 9]}>
      <Cy p={[0, 22, 0]} r={1} rt={0.45} h={44} m={M.white} seg={12} />
      <Bx p={[0, 44.5, 0.6]} s={[1.6, 1.6, 4]} m={M.white} />
      <group ref={el => { rotors.current[i] = el; }} position={[0, 44.5, 2.8]} rotation={[0, 0, i]}>
        {[0, 1, 2].map(k => <Bx key={k} p={[0, 0, 0]} s={[0.8, 34, 0.25]} r={[0, 0, (k * 2 * PI) / 3]} m={M.white} />)}
      </group>
      <Sp p={[0, 45.5, 0]} r={0.3} m={M.aviation} seg={6} />
    </group>)}
  </group>);
}

/* Aéroport : terminal, tour de contrôle, piste, avions */
function Plane({ p, rot = 0 }: { p: V3; rot?: number }) {
  const M = mats();
  return (<group position={p} rotation={[0, rot, 0]}>
    <Cy p={[0, 0, 0]} r={1.6} h={24} m={M.white} rot={[PI / 2, 0, 0]} seg={14} />
    <Sp p={[0, 0, 12]} s={[3.2, 3.2, 4]} m={M.white} seg={14} />
    <Bx p={[0, -0.3, 1]} s={[28, 0.35, 4]} m={M.white} />
    <Bx p={[0, 2.8, -10.5]} s={[0.35, 5, 3]} m={M.navy} />
    <Bx p={[0, 0.5, -10.5]} s={[9, 0.25, 2]} m={M.white} />
    {[-6, 6].map(x => <Cy key={x} p={[x, -1.4, 2]} r={0.8} h={3} rot={[PI / 2, 0, 0]} m={M.metal} seg={10} />)}
  </group>);
}
export function Airport({ b }: P) {
  const M = mats(); const high = useHigh();
  const flying = useRef<THREE.Group>(null);
  const L = b.d - 20, rx = 30;
  useFrame(({ clock }) => {
    const g = flying.current; if (!g) return;
    const T = 38, t = clock.elapsedTime % T;
    if (t < 14) { const u = t / 14; g.position.set(rx, 2 + Math.max(0, u - 0.55) * 30, L / 2 - u * L * 0.85); g.rotation.set(-Math.max(0, u - 0.55) * 0.5, PI, 0); }
    else { const u = (t - 14) / (T - 14); g.position.set(rx + u * 80, 15 + u * 120, -L * 0.35 - u * 300); g.rotation.set(-0.25, PI, 0); }
    g.visible = t < 37;
  });
  const lights = useMemo(() => { const o: { p: V3 }[] = []; for (let z = -L / 2; z <= L / 2; z += 12) o.push({ p: [rx - 11, 0.3, z] }, { p: [rx + 11, 0.3, z] }); return o; }, [L]);
  return (<group>
    <Pl p={[0, 0.04, 0]} s={[b.w, b.d]} m={M.grass} />
    <Pl p={[rx, 0.07, 0]} s={[22, L]} m={M.asphalt} />
    <Pl p={[-10, 0.06, 0]} s={[40, L * 0.7]} m={M.asphalt} />
    <Instances geo={unitPlane()} mat={M.markWhite} items={Array.from({ length: Math.floor(L / 16) }, (_, i) => ({ p: [rx, 0.09, -L / 2 + 8 + i * 16] as V3, s: [0.8, 7, 1] as V3, r: [-PI / 2, 0, 0] as V3 }))} />
    <Instances geo={unitSphere(6)} mat={M.greenLight} items={lights.map(l => ({ ...l, s: [0.5, 0.5, 0.5] as V3 }))} />
    {/* terminal */}
    <group position={[-48, 0, 0]}>
      <Fc p={[0, 6, 0]} s={[30, 12, 130]} style="glassDark" seed={b.seed} />
      <mesh geometry={cachedGeo("termroof", () => { const g = new THREE.CylinderGeometry(1, 1, 1, 24, 1, false, -PI / 2, PI); g.rotateX(-PI / 2); return g; })} material={M.steel} position={[0, 12, 0]} scale={[17, 4, 132]} castShadow />
      <Bx p={[-15.2, 3, 0]} s={[0.3, 5, 110]} m={M.lobbyCool} shadow={false} />
      <Sign text="AÉROPORT INTERNATIONAL" p={[-15.4, 9, 0]} r={[0, -PI / 2, 0]} w={34} h={3.6} o={{ color: "#ffffff", glow: "#2fa8ff", font: "Helvetica, Arial" }} k={2} />
      {[-40, 0, 40].map(z => <Bx key={z} p={[22, 5, z]} s={[14, 3, 3]} m={M.metal} />)}
    </group>
    <Plane p={[-10, 3.2, -40]} rot={-PI / 2} /><Plane p={[-10, 3.2, 0]} rot={-PI / 2} /><Plane p={[-10, 3.2, 40]} rot={-PI / 2} />
    {/* tour de contrôle */}
    <group position={[-30, 0, -95]}>
      <Cy p={[0, 20, 0]} r={2.4} rt={0.8} h={40} m={M.concreteLight} seg={16} />
      <Cy p={[0, 42, 0]} r={5} rt={0.8} h={4} m={M.lobbyCool} seg={16} />
      <Cy p={[0, 44.4, 0]} r={5.6} h={0.8} m={M.darkMetal} seg={16} />
      <Sp p={[0, 46, 0]} r={0.6} m={M.aviation} seg={8} />
    </group>
    {/* hangars */}
    {[100, 135].map(z => <mesh key={z} geometry={cachedGeo("hangar", () => { const g = new THREE.CylinderGeometry(1, 1, 1, 20, 1, false, -PI / 2, PI); g.rotateX(-PI / 2); g.rotateY(PI / 2); return g; })} material={M.metal} position={[-40, 0, z]} scale={[28, 12, 14]} castShadow receiveShadow />)}
    <group ref={flying}><Plane p={[0, 0, 0]} /></group>
  </group>);
}
