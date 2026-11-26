"use client";
// Les quatre établissements principaux, inspirés des intérieurs existants de l'application.
import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { CityBuilding } from "@/lib/city/types";
import { makeScreen, makeTicker, mats, unitPlane, unitSphere } from "./materials";
import { Bx, Colonnade, Cy, Fc, Parapet, Pediment, Pl, Sign, Sp, useDetail, useHigh } from "./kit";
import { Palm } from "./props";

/* Fontaine animée */
export function Fountain({ p, r = 2.2 }: { p: [number, number, number]; r?: number }) {
  const M = mats();
  const jet = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (jet.current) jet.current.scale.y = 3 + Math.sin(clock.elapsedTime * 3 + p[0]) * 0.4; });
  return (<group position={p}>
    <Cy p={[0, 0.35, 0]} r={r} h={0.7} m={M.marble} seg={24} />
    <Cy p={[0, 0.72, 0]} r={r - 0.25} h={0.06} m={M.water} seg={24} shadow={false} />
    <Cy p={[0, 1.2, 0]} r={0.35} h={1.4} m={M.marble} seg={10} />
    <Cy p={[0, 1.95, 0]} r={0.9} h={0.2} m={M.marble} seg={16} />
    <mesh ref={jet} geometry={unitSphere(10)} material={M.glassLight} position={[0, 2.6, 0]} scale={[0.35, 3, 0.35]} />
  </group>);
}

/* Lampe de projection vers le ciel (style Las Vegas) */
function SkyBeam({ p, color, tilt = 0.12 }: { p: [number, number, number]; color: string; tilt?: number }) {
  const high = useHigh();
  const ref = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), [color]);
  const geo = useMemo(() => { const g = new THREE.ConeGeometry(4, 90, 16, 1, true); g.translate(0, -45, 0); g.rotateX(Math.PI); return g; }, []);
  useFrame(({ clock }) => { if (ref.current) { const t = clock.elapsedTime * 0.35 + p[0]; ref.current.rotation.set(Math.sin(t) * tilt, 0, Math.cos(t * 0.8) * tilt); } });
  if (!high) return null;
  return <mesh ref={ref} geometry={geo} material={mat} position={p} />;
}

/* ==================================================================== */
/* CASINO                                                                */
/* ==================================================================== */
export function Casino({ b }: { b: CityBuilding }) {
  const M = mats();
  const detail = useDetail();
  const bulbs = useRef<THREE.Mesh[]>([]);
  useFrame(({ clock }) => {
    const k = Math.floor(clock.elapsedTime * 6);
    bulbs.current.forEach((m, i) => { if (m) m.material = (i + k) % 3 === 0 ? M.bulbsOff : M.bulbs; });
  });
  const bulbPos = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i <= 28; i++) out.push([-10 + (20 * i) / 28, 6.55, 16.1]);
    for (let i = 1; i < 10; i++) { out.push([-10.1, 6.55, 9.2 + (7 * i) / 10]); out.push([10.1, 6.55, 9.2 + (7 * i) / 10]); }
    return out;
  }, []);
  return (<group>
    {/* socle et grande salle */}
    <Bx p={[0, 0.3, -1]} s={[31, 0.6, 21]} m={M.blackMarble} />
    <Bx p={[0, 6.6, -1]} s={[30, 12, 20]} m={M.burgundy} />
    <Bx p={[0, 12.9, -1]} s={[31, 0.8, 21]} m={M.gold} />
    <Bx p={[0, 3.4, -1]} s={[30.3, 0.35, 20.3]} m={M.gold} shadow={false} />
    {/* pilastres dorés */}
    {[-14, -9, 9, 14].map(x => <Bx key={x} p={[x, 6.6, 9.1]} s={[1, 12, 0.5]} m={M.goldDark} />)}
    {/* baies vitrées */}
    <Bx p={[0, 4.2, 9.05]} s={[16, 7.6, 0.3]} m={M.lobby} shadow={false} />
    {[-6, -2, 2, 6].map(x => <Bx key={x} p={[x, 4.2, 9.25]} s={[0.25, 7.6, 0.2]} m={M.gold} shadow={false} />)}
    <Bx p={[-11.5, 6, 9.05]} s={[3, 7, 0.3]} m={M.windowWarm} shadow={false} /><Bx p={[11.5, 6, 9.05]} s={[3, 7, 0.3]} m={M.windowWarm} shadow={false} />
    {/* tour de l'hôtel-casino */}
    <Fc p={[0, 13.3 + 22, -5]} s={[18, 44, 10]} style="glassGold" seed={b.seed} />
    <Bx p={[-9.3, 35.3, -5]} s={[1.2, 44, 10.6]} m={M.burgundyDark} /><Bx p={[9.3, 35.3, -5]} s={[1.2, 44, 10.6]} m={M.burgundyDark} />
    <Bx p={[0, 57.8, -5]} s={[20, 1.2, 11]} m={M.gold} />
    <Bx p={[0, 59.2, -5]} s={[14, 1.6, 7]} m={M.burgundyDark} />
    <Bx p={[0, 57.1, 0.6]} s={[20.2, 0.25, 0.25]} m={M.neonRed} shadow={false} />
    <Bx p={[0, 13.5, 0.6]} s={[20.2, 0.25, 0.25]} m={M.neonGold} shadow={false} />
    <Sign text="GRAND CASINO" p={[0, 54.3, 0.15]} w={16} h={4} o={{ color: "#ffd166", glow: "#ff2a3d" }} k={2.2} />
    <Sign text="GRAND CASINO" p={[0, 54.3, -10.15]} r={[0, Math.PI, 0]} w={16} h={4} o={{ color: "#ffd166", glow: "#ff2a3d" }} k={2.2} />
    {/* ailes */}
    <Fc p={[-12, 13.3 + 9, -6]} s={[6, 18, 8]} style="glassGold" seed={b.seed + 3} />
    <Fc p={[12, 13.3 + 9, -6]} s={[6, 18, 8]} style="glassGold" seed={b.seed + 5} />
    <Bx p={[-12, 31.6, -6]} s={[6.6, 0.6, 8.6]} m={M.gold} /><Bx p={[12, 31.6, -6]} s={[6.6, 0.6, 8.6]} m={M.gold} />
    {/* coupoles */}
    <Sp p={[-11, 13.3, 3]} s={[5, 3.2, 5]} m={M.gold} seg={20} /><Sp p={[11, 13.3, 3]} s={[5, 3.2, 5]} m={M.gold} seg={20} />
    {/* enseigne principale */}
    <Bx p={[0, 10.3, 9.2]} s={[18, 3.6, 0.3]} m={M.burgundyDark} shadow={false} />
    <Sign text="CASINO" p={[0, 10.3, 9.4]} w={17} h={3.6} o={{ color: "#ff3346", glow: "#ff2a3d", border: "#ffc94a" }} k={2.4} />
    {/* marquise (porte-cochère) */}
    <Bx p={[0, 6.95, 12.6]} s={[20.4, 0.7, 7.4]} m={M.burgundyDark} />
    <Bx p={[0, 6.55, 12.6]} s={[19.6, 0.1, 6.8]} m={M.warmLight} shadow={false} />
    <Bx p={[0, 7.4, 16.2]} s={[20.6, 0.3, 0.3]} m={M.gold} shadow={false} />
    {[-9, -3, 3, 9].map(x => <Cy key={x} p={[x, 3.3, 15.6]} r={0.35} h={6.6} m={M.gold} seg={12} />)}
    {bulbPos.map((p, i) => <mesh key={i} ref={el => { if (el) bulbs.current[i] = el; }} geometry={unitSphere(6)} material={M.bulbs} position={p} scale={0.28} />)}
    {/* tapis rouge et parvis */}
    <Pl p={[0, 0.62, 13]} s={[4, 8]} m={M.red} />
    <Bx p={[0, 0.35, 14]} s={[22, 0.1, 9]} m={M.blackMarble} shadow={false} />
    {/* totem vertical */}
    <group position={[14.2, 0, 13.5]}>
      <Bx p={[0, 8, 0]} s={[2.4, 16, 1.4]} m={M.blackMarble} />
      <Bx p={[0, 16.2, 0]} s={[3, 0.5, 1.8]} m={M.gold} />
      <Sign text="CLASS CASINO" p={[0, 8.4, 0.75]} r={[0, 0, Math.PI / 2]} w={14} h={2} o={{ color: "#ffd166", glow: "#ffb020" }} k={2.2} />
      <Sign text="CLASS CASINO" p={[0, 8.4, -0.75]} r={[0, Math.PI, Math.PI / 2]} w={14} h={2} o={{ color: "#ffd166", glow: "#ffb020" }} k={2.2} />
    </group>
    {detail && <><Fountain p={[-7, 0.4, 19]} r={2} /><Fountain p={[7, 0.4, 19]} r={2} />
      <Palm p={[-12, 0.4, 18]} /><Palm p={[12, 0.4, 19]} /><Palm p={[-15, 0.4, 10]} s={0.9} /></>}
    <SkyBeam p={[-9, 59, -5]} color="#ff4d6d" /><SkyBeam p={[9, 59, -5]} color="#ffd166" />
  </group>);
}

/* ==================================================================== */
/* BANQUE                                                                */
/* ==================================================================== */
export function Bank({ b }: { b: CityBuilding }) {
  const M = mats();
  const detail = useDetail();
  return (<group>
    {/* soubassement et marches */}
    <Bx p={[0, 0.5, -1]} s={[30, 1, 22]} m={M.stoneDark} />
    {[0, 1, 2, 3].map(i => <Bx key={i} p={[0, 0.15 + i * 0.3, 11.6 - i * 0.6]} s={[22 - i * 0.4, 0.3, 1.2]} m={M.marble} />)}
    {/* salle des guichets */}
    <Bx p={[0, 8, -2.5]} s={[26, 14, 15]} m={M.stone} />
    <Bx p={[0, 8, 5.6]} s={[18, 9, 0.3]} m={M.lobby} shadow={false} />
    {[-6, 0, 6].map(x => <Bx key={x} p={[x, 5.5, 5.8]} s={[3, 5, 0.2]} m={M.goldDark} shadow={false} />)}
    {/* portique */}
    <Bx p={[0, 1.2, 8]} s={[26, 0.4, 6]} m={M.marble} />
    <Colonnade x0={-11.5} x1={11.5} n={8} z={9.8} y={1.4} h={12} r={0.65} m={M.marble} capM={M.stone} />
    <Bx p={[0, 14.2, 8]} s={[26.4, 1.6, 6.4]} m={M.stone} />
    <Bx p={[0, 15.1, 8]} s={[27, 0.3, 6.8]} m={M.stoneDark} />
    <Pediment p={[0, 15.25, 8]} w={26.6} h={4.2} depth={6.2} m={M.stone} />
    <Sign text="BANQUE" p={[0, 14.2, 11.25]} w={12} h={1.3} o={{ color: "#f5d77a", glow: "#d4af37", sub: undefined }} k={1.8} />
    <Cy p={[0, 16.8, 11.15]} r={1.4} h={0.25} m={M.gold} rot={[Math.PI / 2, 0, 0]} seg={24} />
    <Sign text="◈" p={[0, 16.8, 11.3]} w={2.4} h={2.4} o={{ color: "#3a2a0a", w: 256, h: 256 }} k={1} />
    {/* tour de verre et pierre */}
    <Fc p={[0, 15 + 15.5, -6]} s={[18, 31, 12]} style="glassTeal" seed={b.seed} />
    {[-9.4, -3.1, 3.1, 9.4].map(x => <Bx key={x} p={[x, 30.5, 0.2]} s={[0.8, 31, 0.6]} m={M.stone} />)}
    <Bx p={[-9.4, 30.5, -6]} s={[0.8, 31, 12.4]} m={M.stone} /><Bx p={[9.4, 30.5, -6]} s={[0.8, 31, 12.4]} m={M.stone} />
    <Bx p={[0, 46.6, -6]} s={[19.6, 1.4, 13]} m={M.stone} />
    <Bx p={[0, 47.8, -6]} s={[12, 1, 8]} m={M.stoneDark} />
    <Bx p={[0, 46.6, 0.55]} s={[19.6, 0.2, 0.2]} m={M.neonGreen} shadow={false} />
    <Sign text="BANQUE ◈ CLASS" p={[0, 44.4, 0.45]} w={15} h={2.6} o={{ color: "#e8fff6", glow: "#34d399" }} k={2} />
    <Sign text="BANQUE ◈ CLASS" p={[0, 44.4, -12.45]} r={[0, Math.PI, 0]} w={15} h={2.6} o={{ color: "#e8fff6", glow: "#34d399" }} k={2} />
    {/* drapeaux et lanternes */}
    {detail && [-13, 13].map(x => <group key={x} position={[x, 0, 13]}>
      <Cy p={[0, 6, 0]} r={0.1} h={12} m={M.steel} seg={6} />
      <Bx p={[1.3, 11, 0]} s={[2.4, 1.5, 0.05]} m={x < 0 ? M.navy : M.gold} shadow={false} />
    </group>)}
    {[-10.5, 10.5].map(x => <group key={x} position={[x, 1.2, 12.6]}><Bx p={[0, 0.6, 0]} s={[1, 1.2, 1]} m={M.stoneDark} /><Cy p={[0, 1.9, 0]} r={0.08} h={1.4} m={M.darkMetal} seg={6} /><Bx p={[0, 2.8, 0]} s={[0.6, 0.8, 0.6]} m={M.warmLight} shadow={false} /></group>)}
  </group>);
}

/* ==================================================================== */
/* SPORTSBOOK                                                            */
/* ==================================================================== */
export function Sportsbook({ b }: { b: CityBuilding }) {
  const M = mats();
  const detail = useDetail();
  const screen = useMemo(() => makeScreen(), []);
  const screenMat = useMemo(() => { const m = new THREE.MeshBasicMaterial({ map: screen.texture, toneMapped: false }); m.color.setScalar(1.5); return m; }, [screen]);
  const ticker = useMemo(() => makeTicker("PSG 2-1 OM  •  REAL 3-3 BARÇA  •  LAKERS 108-101  •  NADAL 6-4 6-3  •  COTE DU JOUR 4.20  •  ", "#ffd166"), []);
  const tickerMat = useMemo(() => { const m = new THREE.MeshBasicMaterial({ map: ticker, toneMapped: false }); m.color.setScalar(1.6); return m; }, [ticker]);
  const archGeo = useMemo(() => { const g = new THREE.CylinderGeometry(10.5, 10.5, 31, 32, 1, false, -Math.PI / 2, Math.PI); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2); return g; }, []);
  const last = useRef(0);
  useFrame(({ clock }) => {
    ticker.offset.x = (clock.elapsedTime * 0.04) % 1;
    if (clock.elapsedTime - last.current > 1.6) { last.current = clock.elapsedTime; screen.draw(); }
  });
  return (<group>
    <Bx p={[0, 0.25, 0]} s={[31, 0.5, 23]} m={M.blackMarble} />
    {/* volume principal vitré */}
    <Fc p={[0, 6.2, -1]} s={[30, 11.4, 20]} style="glassDark" seed={b.seed} />
    <Bx p={[0, 12, -1]} s={[30.6, 0.6, 20.6]} m={M.darkMetal} />
    {/* toiture en voûte */}
    <mesh geometry={archGeo} material={M.steel} position={[0, 12.2, -1]} scale={[1, 0.5, 0.98]} castShadow receiveShadow />
    {[-12, -6, 0, 6, 12].map(x => <mesh key={x} geometry={archGeo} material={M.darkMetal} position={[x, 12.25, -1]} scale={[0.012, 0.51, 0.99]} />)}
    {/* mur LED et écran géant */}
    <Bx p={[0, 7.4, 9.15]} s={[22, 7, 0.4]} m={M.darkMetal} />
    <mesh geometry={unitPlane()} material={screenMat} position={[0, 7.4, 9.4]} scale={[21, 6.2, 1]} />
    <mesh geometry={unitPlane()} material={screenMat} position={[15.05, 7, -1]} rotation={[0, Math.PI / 2, 0]} scale={[12, 4.6, 1]} />
    <mesh geometry={unitPlane()} material={screenMat} position={[-15.05, 7, -1]} rotation={[0, -Math.PI / 2, 0]} scale={[12, 4.6, 1]} />
    <mesh geometry={unitPlane()} material={tickerMat} position={[0, 11.3, 9.05]} scale={[30, 0.9, 1]} />
    {/* néons de contour */}
    <Bx p={[0, 12.35, 9.35]} s={[30.6, 0.18, 0.18]} m={M.neonBlue} shadow={false} />
    <Bx p={[0, 0.55, 9.35]} s={[30.6, 0.12, 0.12]} m={M.neonRed} shadow={false} />
    {/* entrée */}
    <Bx p={[0, 1.95, 9.1]} s={[12, 3.4, 0.3]} m={M.lobbyCool} shadow={false} />
    <Bx p={[0, 3.9, 11]} s={[14, 0.35, 4]} m={M.darkMetal} />
    <Bx p={[0, 3.7, 11]} s={[13.4, 0.05, 3.6]} m={M.coolLight} shadow={false} />
    {/* enseigne */}
    <Bx p={[0, 14.6, 9.6]} s={[17, 3.2, 0.4]} m={M.darkMetal} />
    <Sign text="♛ SPORTSBOOK" p={[0, 14.6, 9.85]} w={16.5} h={3} o={{ color: "#ffd166", glow: "#d4af37" }} k={2.2} />
    {/* totem cotes en direct */}
    <group position={[-14, 0, 12.5]}>
      <Bx p={[0, 7, 0]} s={[2.6, 14, 1.4]} m={M.darkMetal} />
      <Sign text="LIVE" p={[0, 11.5, 0.72]} w={2.3} h={1.4} o={{ color: "#ff3b47", glow: "#ff3b47", w: 512, h: 256 }} k={2.4} />
      <Sign text="1.85" p={[0, 9.2, 0.72]} w={2.3} h={1.1} o={{ color: "#ffffff", glow: "#2fa8ff", w: 512, h: 256 }} />
      <Sign text="3.40" p={[0, 7.6, 0.72]} w={2.3} h={1.1} o={{ color: "#ffffff", glow: "#2fa8ff", w: 512, h: 256 }} />
      <Sign text="4.20" p={[0, 6, 0.72]} w={2.3} h={1.1} o={{ color: "#ffffff", glow: "#2fa8ff", w: 512, h: 256 }} />
    </group>
    {detail && <><Palm p={[11, 0.5, 13]} /><Palm p={[15, 0.5, 9]} s={0.85} /></>}
    <SkyBeam p={[-10, 17, -1]} color="#2fa8ff" tilt={0.2} /><SkyBeam p={[10, 17, -1]} color="#2fa8ff" tilt={0.2} />
  </group>);
}

/* ==================================================================== */
/* CARD SHOP                                                             */
/* ==================================================================== */
export function CardShop({ b }: { b: CityBuilding }) {
  const M = mats();
  const detail = useDetail();
  const card = useRef<THREE.Group>(null);
  const vitrine = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1c1030", emissive: new THREE.Color("#b98cff"), emissiveIntensity: 0.9, roughness: 0.4 }), []);
  const boosterMats = useMemo(() => ["#ffd166", "#c4a1ff", "#4fd1ff", "#ff6b9d", "#38f28a", "#ff8a3d"].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.4, emissive: new THREE.Color(c), emissiveIntensity: 0.35 })), []);
  useFrame(({ clock }) => { if (card.current) { card.current.rotation.y = clock.elapsedTime * 0.5; card.current.position.y = 15.2 + Math.sin(clock.elapsedTime * 1.3) * 0.3; } });
  const boosters = useMemo(() => {
    const out: { p: [number, number, number]; m: number }[] = [];
    [-6.2, 6.2].forEach(cx => { for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) out.push({ p: [cx - 3.4 + i * 1.36, 1.3 + row * 1.35, 6.75], m: (i + row * 2 + (cx > 0 ? 3 : 0)) % 6 }); });
    return out;
  }, []);
  return (<group>
    <Bx p={[0, 0.2, 0]} s={[24.5, 0.4, 18.5]} m={M.stoneDark} />
    {/* rez-de-chaussée boutique */}
    <Bx p={[0, 3.2, -1.5]} s={[24, 6, 15]} m={M.blackMarble} />
    <Bx p={[-6.2, 3.1, 6.3]} s={[9.6, 4.6, 0.6]} m={vitrine} shadow={false} />
    <Bx p={[6.2, 3.1, 6.3]} s={[9.6, 4.6, 0.6]} m={vitrine} shadow={false} />
    {boosters.map((x, i) => <Bx key={i} p={x.p} s={[1, 1.15, 0.2]} m={boosterMats[x.m]} shadow={false} />)}
    <Bx p={[-6.2, 3.1, 7.05]} s={[9.6, 4.6, 0.08]} m={M.glassLight} shadow={false} /><Bx p={[6.2, 3.1, 7.05]} s={[9.6, 4.6, 0.08]} m={M.glassLight} shadow={false} />
    {[-11.4, -1, 1, 11.4].map(x => <Bx key={x} p={[x, 3.2, 6.6]} s={[0.6, 6, 0.9]} m={M.wood} />)}
    <Bx p={[0, 2.1, 6.4]} s={[2, 3.8, 0.3]} m={M.lobby} shadow={false} />
    {/* auvent et enseigne */}
    <mesh geometry={unitPlane()} material={M.awningPurple} position={[0, 5.55, 8.1]} rotation={[-Math.PI / 2 + 0.45, 0, 0]} scale={[24, 2.6, 1]} castShadow />
    <Bx p={[0, 7.4, 6.4]} s={[16, 2.6, 0.4]} m={M.darkMetal} />
    <Sign text="CARD SHOP" p={[0, 7.4, 6.65]} w={15.4} h={2.5} o={{ color: "#f3e8ff", glow: "#b77dff", border: "#b77dff" }} k={2.3} />
    {/* étage */}
    <Fc p={[0, 6.2 + 2.6, -1.5]} s={[24, 5.2, 15]} style="brick" seed={b.seed} />
    <Bx p={[0, 11.5, -1.5]} s={[24.6, 0.5, 15.6]} m={M.stoneDark} />
    <Parapet w={24} d={15} y={11.6} m={M.stoneDark} h={0.8} />
    {/* carte géante holographique */}
    <group ref={card} position={[0, 15.2, -1.5]}>
      <Bx p={[0, 0, 0]} s={[4.6, 6.4, 0.25]} m={M.card} />
      <Bx p={[0, 0, 0]} s={[4.9, 6.7, 0.18]} m={M.neonPurple} shadow={false} />
    </group>
    <Cy p={[0, 12.6, -1.5]} r={1.2} h={0.8} m={M.darkMetal} seg={16} />
    {/* enseigne drapeau */}
    <group position={[12.4, 6.6, 5.5]}>
      <Bx p={[0.9, 0, 0]} s={[1.8, 0.1, 0.1]} m={M.darkMetal} shadow={false} />
      <Sign text="BOOSTERS" p={[1.6, -1, 0]} r={[0, Math.PI / 2, 0]} w={2.6} h={1.3} o={{ color: "#ffd166", bg: "#2a1050", border: "#ffd166", w: 512, h: 256 }} k={1.4} />
    </group>
    {detail && <><Bx p={[-9, 0.9, 10.5]} s={[2.6, 1, 1]} m={M.wood} /><Bx p={[9, 0.9, 10.5]} s={[2.6, 1, 1]} m={M.wood} /></>}
  </group>);
}
