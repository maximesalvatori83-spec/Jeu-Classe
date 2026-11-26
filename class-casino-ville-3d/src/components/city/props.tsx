"use client";
// Mobilier urbain instancié (arbres, lampadaires, bancs, feux, passages piétons, marquages).
// L'instanciation permet d'afficher des centaines d'objets en quelques appels de rendu.
import * as THREE from "three";
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AVENUES, CENTERS, ROUNDABOUT_R, rng } from "@/lib/city/layout";
import { BUILDINGS } from "@/lib/city/buildings";
import { useCity } from "@/lib/city/store";
import { cachedGeo, mats, unitBox, unitCyl, unitPlane, unitSphere } from "./materials";
import { Cy, Sp } from "./kit";

type V3 = [number, number, number];
const dummy = new THREE.Object3D();

/** InstancedMesh générique à partir d'une liste de transformations */
export function Instances({ geo, mat, items, color, shadow = false }: { geo: THREE.BufferGeometry; mat: THREE.Material; items: { p: V3; s?: V3; r?: V3 }[]; color?: (i: number) => THREE.Color; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    items.forEach((it, i) => {
      dummy.position.set(...it.p); dummy.scale.set(...(it.s ?? [1, 1, 1])); dummy.rotation.set(...(it.r ?? [0, 0, 0])); dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      if (color) m.setColorAt(i, color(i));
    });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items, color]);
  if (!items.length) return null;
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} castShadow={shadow} receiveShadow frustumCulled={false} />;
}

/* Palmier (utilisé devant le casino) */
export function Palm({ p, s = 1 }: { p: V3; s?: number }) {
  const M = mats();
  const leaf = cachedGeo("palmleaf", () => { const g = new THREE.ConeGeometry(0.5, 4.5, 4, 1); g.rotateZ(Math.PI / 2); g.translate(2.2, 0, 0); g.scale(1, 0.25, 1); return g; });
  const leafMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2e6b34", roughness: 0.8, side: THREE.DoubleSide }), []);
  return (<group position={p} scale={s}>
    {[0, 1, 2, 3].map(i => <Cy key={i} p={[Math.sin(i * 0.5) * 0.2, 1.1 + i * 2.1, 0]} r={0.28 - i * 0.03} h={2.2} m={M.wood} seg={7} />)}
    {[0, 1, 2, 3, 4, 5, 6].map(i => <mesh key={i} geometry={leaf} material={leafMat} position={[0, 8.6, 0]} rotation={[0, (i / 7) * Math.PI * 2, -0.35]} castShadow />)}
    <Sp p={[0, 8.6, 0]} r={0.45} m={M.wood} seg={8} />
  </group>);
}

/* Points de pose le long des trottoirs de chaque îlot */
function sidewalkPoints(step: number, inset: number) {
  const pts: { x: number; z: number; rot: number }[] = [];
  for (const cx of CENTERS) for (const cz of CENTERS) {
    const e = 20 - inset;
    for (let t = -e + step / 2; t <= e - step / 2 + 0.01; t += step) {
      pts.push({ x: cx + t, z: cz - e, rot: Math.PI }, { x: cx + t, z: cz + e, rot: 0 }, { x: cx - e, z: cz + t, rot: -Math.PI / 2 }, { x: cx + e, z: cz + t, rot: Math.PI / 2 });
    }
  }
  return pts;
}

/** Ne pas planter d'arbres/poteaux devant les grands bâtiments principaux */
const nearMain = (x: number, z: number) => Math.abs(Math.abs(x) - 26) < 21 && Math.abs(Math.abs(z) - 26) < 21 && Math.abs(x) + Math.abs(z) < 44;

export function StreetFurniture() {
  const M = mats();
  const q = useCity(s => s.quality);
  const { lamps, trees, benches } = useMemo(() => {
    const lamps = sidewalkPoints(13, 0.9);
    const R = rng(42);
    const trees: { x: number; z: number; s: number }[] = [];
    sidewalkPoints(13, 1.4).forEach((p, i) => { const off = 6.5; const dx = p.rot === Math.PI / 2 || p.rot === -Math.PI / 2 ? 0 : off; const dz = dx ? 0 : off;
      const x = p.x + (dx && (i % 2 ? 1 : -1) * 0), z = p.z; void dz;
      if (R() < 0.8 && !nearMain(x, z)) trees.push({ x: p.x + (Math.abs(Math.sin(p.rot)) > 0.5 ? 0 : 6.5), z: p.z + (Math.abs(Math.sin(p.rot)) > 0.5 ? 6.5 : 0), s: 0.8 + R() * 0.45 }); });
    // parcs, villas, places
    BUILDINGS.forEach(b => {
      const r2 = rng(b.seed);
      const n = b.archetype === "park" ? 26 : b.archetype === "villa" ? 6 : b.archetype === "house" ? 3 : b.archetype === "university" ? 10 : b.archetype === "cityHall" ? 6 : b.archetype === "smallHouse" ? 1 : 0;
      for (let i = 0; i < n; i++) {
        let lx = (r2() - 0.5) * b.w * 0.92, lz = (r2() - 0.5) * b.d * 0.92;
        if (b.archetype === "park" && Math.abs(lx) < 6 && Math.abs(lz) < 6) continue;
        if (b.archetype === "park" && (Math.abs(lx) < 1.8 || Math.abs(lz) < 1.8)) continue;
        if (b.archetype === "villa" || b.archetype === "house") { lz = -b.d / 2 + 1.5 + r2() * 3; }
        if (b.archetype === "university" || b.archetype === "cityHall") { lz = b.d / 2 - 3 - r2() * 4; if (Math.abs(lx) < 4) continue; }
        const c = Math.cos(b.rot), s = Math.sin(b.rot);
        trees.push({ x: b.x + lx * c + lz * s, z: b.z - lx * s + lz * c, s: 0.8 + r2() * 0.6 });
      }
    });
    // ceinture verte autour de la ville
    for (let i = 0; i < 160; i++) { const a = R() * Math.PI * 2, r = 330 + R() * 140; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (x > 170 && Math.abs(z) < 180) continue; trees.push({ x, z, s: 1 + R() * 0.8 }); }
    for (let i = 0; i < 70; i++) { const x = -175 - R() * 70, z = -165 + R() * 330; if (Math.abs(x + 202) < 6) continue; if (CENTERS.some(c => Math.abs(z - c) < 13) && (Math.abs(x + 182) < 14 || Math.abs(x + 224) < 14)) continue; trees.push({ x, z, s: 0.9 + R() * 0.7 }); }
    const benches = sidewalkPoints(26, 1.6).filter((_, i) => i % 2 === 0).filter(p => !nearMain(p.x, p.z));
    return { lamps, trees, benches };
  }, []);

  const treeCount = q === "low" ? Math.floor(trees.length * 0.5) : trees.length;
  const tr = useMemo(() => trees.slice(0, treeCount), [trees, treeCount]);
  const trunkGeo = unitCyl(6);
  const crownGeo = cachedGeo("crown", () => new THREE.IcosahedronGeometry(1, 1));
  const crownMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85, flatShading: true }), []);
  const crownColor = useMemo(() => { const pal = ["#2f5d2a", "#3a6b2e", "#28502a", "#4a6f2c", "#355e33", "#5b6e2a"].map(c => new THREE.Color(c)); return (i: number) => pal[i % pal.length]; }, []);
  const lampItems = useMemo(() => lamps.filter(l => !nearMain(l.x, l.z)), [lamps]);
  const armGeo = unitBox();

  return (<group>
    {/* arbres */}
    <Instances geo={trunkGeo} mat={M.wood} items={tr.map(t => ({ p: [t.x, 1.3 * t.s, t.z] as V3, s: [0.38 * t.s, 2.6 * t.s, 0.38 * t.s] as V3 }))} />
    <Instances geo={crownGeo} mat={crownMat} color={crownColor} shadow={q === "high"} items={tr.map(t => ({ p: [t.x, 4 * t.s, t.z] as V3, s: [2 * t.s, 2.3 * t.s, 2 * t.s] as V3 }))} />
    <Instances geo={crownGeo} mat={crownMat} color={(i) => crownColor(i + 2)} items={tr.map((t, i) => ({ p: [t.x + ((i % 3) - 1) * 0.5 * t.s, 5.4 * t.s, t.z + ((i % 2) - 0.5) * 0.6 * t.s] as V3, s: [1.3 * t.s, 1.4 * t.s, 1.3 * t.s] as V3 }))} />
    {/* lampadaires */}
    <Instances geo={trunkGeo} mat={M.darkMetal} items={lampItems.map(l => ({ p: [l.x, 3.2, l.z] as V3, s: [0.18, 6.4, 0.18] as V3 }))} />
    <Instances geo={armGeo} mat={M.darkMetal} items={lampItems.map(l => ({ p: [l.x + Math.sin(l.rot) * 0.8, 6.35, l.z + Math.cos(l.rot) * 0.8] as V3, s: [0.12, 0.12, 1.6] as V3, r: [0, l.rot, 0] as V3 }))} />
    <Instances geo={armGeo} mat={M.warmLight} items={lampItems.map(l => ({ p: [l.x + Math.sin(l.rot) * 1.4, 6.2, l.z + Math.cos(l.rot) * 1.4] as V3, s: [0.5, 0.18, 0.8] as V3, r: [0, l.rot, 0] as V3 }))} />
    <Instances geo={unitPlane()} mat={M.lampGlow} items={lampItems.map(l => ({ p: [l.x + Math.sin(l.rot) * 2.2, 0.08, l.z + Math.cos(l.rot) * 2.2] as V3, s: [11, 11, 1] as V3, r: [-Math.PI / 2, 0, 0] as V3 }))} />
    {/* bancs */}
    {q !== "low" && <Instances geo={armGeo} mat={M.wood} items={benches.map(b => ({ p: [b.x, 0.75, b.z] as V3, s: [2.2, 0.15, 0.7] as V3, r: [0, b.rot, 0] as V3 }))} />}
    {q !== "low" && <Instances geo={armGeo} mat={M.wood} items={benches.map(b => ({ p: [b.x - Math.sin(b.rot) * 0.35, 1.1, b.z - Math.cos(b.rot) * 0.35] as V3, s: [2.2, 0.6, 0.1] as V3, r: [0, b.rot, 0] as V3 }))} />}
  </group>);
}

/* ------------------------------------------------------------------ */
/* Feux tricolores animés                                              */
/* ------------------------------------------------------------------ */
export function TrafficLights() {
  const M = mats();
  const poles = useMemo(() => {
    const out: { x: number; z: number; rot: number; axis: 0 | 1 }[] = [];
    for (const ax of AVENUES.slice(1, -1)) for (const az of AVENUES.slice(1, -1)) {
      if (ax === 0 && az === 0) continue;
      out.push({ x: ax + 7, z: az + 7, rot: 0, axis: 0 }, { x: ax - 7, z: az - 7, rot: Math.PI, axis: 0 }, { x: ax - 7, z: az + 7, rot: -Math.PI / 2, axis: 1 }, { x: ax + 7, z: az - 7, rot: Math.PI / 2, axis: 1 });
    }
    return out;
  }, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const phase = useRef(-1);
  const colors = useMemo(() => ({ red: new THREE.Color("#ff2020").multiplyScalar(3), green: new THREE.Color("#20ff6a").multiplyScalar(2.5), amber: new THREE.Color("#ffb020").multiplyScalar(2.5) }), []);
  const lightMat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime % 16; const ph = t < 7 ? 0 : t < 8 ? 1 : t < 15 ? 2 : 3;
    if (ph === phase.current || !ref.current) return; phase.current = ph;
    poles.forEach((p, i) => {
      const go = p.axis === 0 ? ph === 0 : ph === 2, amber = p.axis === 0 ? ph === 1 : ph === 3;
      ref.current!.setColorAt(i, amber ? colors.amber : go ? colors.green : colors.red);
    });
    ref.current.instanceColor!.needsUpdate = true;
  });
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    poles.forEach((p, i) => { dummy.position.set(p.x + Math.sin(p.rot) * 0.36, 4.3, p.z + Math.cos(p.rot) * 0.36); dummy.scale.setScalar(0.32); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, colors.red); });
    m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere();
  }, [poles, colors]);
  return (<group>
    <Instances geo={unitCyl(6)} mat={M.darkMetal} items={poles.map(p => ({ p: [p.x, 2.4, p.z] as V3, s: [0.16, 4.8, 0.16] as V3 }))} />
    <Instances geo={unitBox()} mat={M.rubber} items={poles.map(p => ({ p: [p.x, 4.3, p.z] as V3, s: [0.5, 1.5, 0.5] as V3, r: [0, p.rot, 0] as V3 }))} />
    <instancedMesh ref={ref} args={[unitSphere(8), lightMat, poles.length]} frustumCulled={false} />
  </group>);
}

/* ------------------------------------------------------------------ */
/* Marquages au sol : pointillés et passages piétons                   */
/* ------------------------------------------------------------------ */
export function RoadMarkings() {
  const M = mats();
  const { dashes, zebra, stops } = useMemo(() => {
    const dashes: { p: V3; s: V3 }[] = [], zebra: { p: V3; s: V3 }[] = [], stops: { p: V3; s: V3 }[] = [];
    const L = 162;
    for (const a of AVENUES) {
      for (let t = -L + 2; t < L; t += 6) {
        const nearInter = AVENUES.some(b => Math.abs(t - b) < 9);
        if (nearInter) continue;
        if (a === 0 && Math.abs(t) < ROUNDABOUT_R + 6) continue;
        dashes.push({ p: [a, 0.04, t], s: [0.22, 2.6, 1] }, { p: [t, 0.04, a], s: [2.6, 0.22, 1] });
      }
    }
    for (const ax of AVENUES) for (const az of AVENUES) {
      if (Math.abs(ax) === 156 || Math.abs(az) === 156) continue;
      for (let k = -4; k <= 4; k++) {
        const o = k * 1.2;
        zebra.push({ p: [ax + o, 0.045, az + 7.6], s: [0.6, 2.6, 1] }, { p: [ax + o, 0.045, az - 7.6], s: [0.6, 2.6, 1] }, { p: [ax + 7.6, 0.045, az + o], s: [2.6, 0.6, 1] }, { p: [ax - 7.6, 0.045, az + o], s: [2.6, 0.6, 1] });
      }
      stops.push({ p: [ax - 3, 0.045, az - 9.3], s: [5.6, 0.35, 1] }, { p: [ax + 3, 0.045, az + 9.3], s: [5.6, 0.35, 1] }, { p: [ax + 9.3, 0.045, az - 3], s: [0.35, 5.6, 1] }, { p: [ax - 9.3, 0.045, az + 3], s: [0.35, 5.6, 1] });
    }
    return { dashes, zebra: zebra.filter(z => Math.hypot(z.p[0], z.p[2]) > ROUNDABOUT_R + 5), stops: stops.filter(z => Math.hypot(z.p[0], z.p[2]) > ROUNDABOUT_R + 5) };
  }, []);
  const R: V3 = [-Math.PI / 2, 0, 0];
  return (<group>
    <Instances geo={unitPlane()} mat={M.markWhite} items={dashes.map(d => ({ ...d, r: R }))} />
    <Instances geo={unitPlane()} mat={M.markWhite} items={zebra.map(d => ({ ...d, r: R }))} />
    <Instances geo={unitPlane()} mat={M.markWhite} items={stops.map(d => ({ ...d, r: R }))} />
  </group>);
}
