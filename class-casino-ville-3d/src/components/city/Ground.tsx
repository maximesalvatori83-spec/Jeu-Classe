"use client";
// Sol, voirie, trottoirs, place centrale, voie ferrée et relief lointain.
import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AVENUES, CENTERS, CORE, OUTER_ROADS, RAIL_Z, ROUNDABOUT_R, rng } from "@/lib/city/layout";
import { mats, unitBox, unitPlane } from "./materials";
import { Bx, Cy, Pl, Sign } from "./kit";
import { Instances, Palm } from "./props";
import { Fountain } from "./landmarks";

type V3 = [number, number, number];
const MAIN_BLOCKS = [[-26, -26], [26, -26], [26, 26], [-26, 26]];

export default function Ground() {
  const M = mats();
  const coin = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (coin.current) coin.current.rotation.y += dt * 0.5; });

  const sleepers = useMemo(() => Array.from({ length: 300 }, (_, i) => ({ p: [-450 + i * 3, 0.25, RAIL_Z] as V3, s: [0.5, 0.15, 3.2] as V3 })), []);
  const outerDashes = useMemo(() => {
    const out: { p: V3; s: V3; r: V3 }[] = [];
    OUTER_ROADS.forEach(([x1, z1, x2, z2]) => {
      const L = Math.hypot(x2 - x1, z2 - z1); const n = Math.floor(L / 6);
      for (let i = 1; i < n; i++) { const t = i / n; out.push({ p: [x1 + (x2 - x1) * t, 0.07, z1 + (z2 - z1) * t], s: x1 === x2 ? [0.22, 2.6, 1] : [2.6, 0.22, 1], r: [-Math.PI / 2, 0, 0] }); }
    });
    return out;
  }, []);
  const hills = useMemo(() => { const R = rng(77); return Array.from({ length: 22 }, () => { const a = R() * Math.PI * 2, r = 620 + R() * 260; return { p: [Math.cos(a) * r, -10, Math.sin(a) * r] as V3, s: [120 + R() * 160, 40 + R() * 90, 120 + R() * 160] as V3 }; }); }, []);
  const hillMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1c2a20", roughness: 1, flatShading: true }), []);
  const hillGeo = useMemo(() => new THREE.IcosahedronGeometry(1, 2), []);

  return (<group>
    {/* terrain et relief lointain */}
    <Pl p={[0, -0.02, 0]} s={[2400, 2400]} m={M.terrain} tile={60} />
    <Instances geo={hillGeo} mat={hillMat} items={hills} />
    <Cy p={[-300, 0.02, 270]} r={70} h={0.1} m={M.water} seg={48} shadow={false} />

    {/* bitume du centre-ville */}
    <Pl p={[0, 0.02, 0]} s={[CORE * 2, CORE * 2]} m={M.asphalt} tile={14} />

    {/* îlots : bordures + trottoirs */}
    {CENTERS.map(cx => CENTERS.map(cz => <group key={`${cx}|${cz}`} position={[cx, 0, cz]}>
      <Bx p={[0, 0.15, 0]} s={[40, 0.3, 40]} m={M.concreteLight} />
      <Pl p={[0, 0.31, 0]} s={[40, 40]} m={M.sidewalk} tile={4} />
    </group>))}
    {/* parvis des 4 établissements principaux */}
    {MAIN_BLOCKS.map(([x, z]) => <Pl key={`${x}${z}`} p={[x, 0.32, z]} s={[37, 37]} m={M.plazaMarble} tile={8} />)}

    {/* routes de périphérie */}
    {OUTER_ROADS.map(([x1, z1, x2, z2, w], i) => {
      const L = Math.hypot(x2 - x1, z2 - z1);
      return <Pl key={i} p={[(x1 + x2) / 2, 0.04 + i * 0.002, (z1 + z2) / 2]} s={x1 === x2 ? [w, L + w] : [L + w, w]} m={M.road} tile={14} />;
    })}
    <Instances geo={unitPlane()} mat={M.markWhite} items={outerDashes} />

    {/* place centrale : rond-point, fontaine et pièce d'or géante */}
    <group>
      <Cy p={[0, 0.25, 0]} r={ROUNDABOUT_R} h={0.5} m={M.concreteLight} seg={48} />
      <Cy p={[0, 0.52, 0]} r={ROUNDABOUT_R - 0.6} h={0.06} m={M.grass} seg={48} shadow={false} />
      <Cy p={[0, 0.56, 0]} r={5.4} h={0.1} m={M.plazaMarble} seg={40} shadow={false} />
      <Cy p={[0, 0.9, 0]} r={4.6} h={0.8} m={M.marble} seg={40} />
      <Cy p={[0, 1.32, 0]} r={4.2} h={0.08} m={M.water} seg={40} shadow={false} />
      <Fountain p={[-3, 1.2, 0]} r={0.9} /><Fountain p={[3, 1.2, 0]} r={0.9} /><Fountain p={[0, 1.2, -3]} r={0.9} /><Fountain p={[0, 1.2, 3]} r={0.9} />
      <Cy p={[0, 3.5, 0]} r={0.8} h={5} m={M.marble} seg={16} />
      <group ref={coin} position={[0, 8.6, 0]}>
        <Cy p={[0, 0, 0]} r={2.6} h={0.5} m={M.gold} rot={[Math.PI / 2, 0, 0]} seg={40} />
        <Sign text="◈" p={[0, 0, 0.27]} w={3.6} h={3.6} o={{ color: "#fff2c4", glow: "#ffc94a", w: 256, h: 256 }} k={2} />
        <Sign text="◈" p={[0, 0, -0.27]} r={[0, Math.PI, 0]} w={3.6} h={3.6} o={{ color: "#fff2c4", glow: "#ffc94a", w: 256, h: 256 }} k={2} />
      </group>
      {[0, 1, 2, 3, 4, 5].map(i => { const a = (i / 6) * Math.PI * 2 + 0.5; return <Palm key={i} p={[Math.cos(a) * 7, 0.5, Math.sin(a) * 7]} s={0.75} />; })}
    </group>

    {/* voie ferrée */}
    <Pl p={[0, 0.05, RAIL_Z]} s={[900, 6]} m={M.ballast} tile={6} />
    <Instances geo={unitBox()} mat={M.wood} items={sleepers} />
    <Bx p={[0, 0.42, RAIL_Z - 0.75]} s={[900, 0.18, 0.15]} m={M.rail} shadow={false} />
    <Bx p={[0, 0.42, RAIL_Z + 0.75]} s={[900, 0.18, 0.15]} m={M.rail} shadow={false} />
    {/* passages à niveau */}
    {[-104, 104].map(x => <Pl key={x} p={[x, 0.46, RAIL_Z]} s={[10, 7]} m={M.road} tile={10} />)}
  </group>);
}

/** Avenues : pour la compatibilité avec les marquages et les feux */
export const avenueList = AVENUES;
