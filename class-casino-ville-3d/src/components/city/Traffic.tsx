"use client";
// Ville vivante : voitures (avec phares), piétons, train.
import * as THREE from "three";
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AVENUES, CENTERS, OUTER_ROADS, RAIL_Z, rng } from "@/lib/city/layout";
import { useCity } from "@/lib/city/store";
import { cachedGeo, mats, unitBox, unitSphere } from "./materials";
import { Bx } from "./kit";

type Path = { pts: THREE.Vector2[]; cum: number[]; len: number; loop: boolean };

function makePath(pts: [number, number][], loop = false): Path {
  const v = pts.map(p => new THREE.Vector2(p[0], p[1]));
  if (loop) v.push(v[0].clone());
  const cum = [0];
  for (let i = 1; i < v.length; i++) cum.push(cum[i - 1] + v[i].distanceTo(v[i - 1]));
  return { pts: v, cum, len: cum[cum.length - 1], loop };
}
const tmp = new THREE.Vector2();
function sample(p: Path, d: number, out: { x: number; z: number; a: number }) {
  d = ((d % p.len) + p.len) % p.len;
  let lo = 0, hi = p.cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p.cum[m] <= d) lo = m; else hi = m; }
  const a = p.pts[lo], b = p.pts[hi]; const seg = p.cum[hi] - p.cum[lo] || 1; const t = (d - p.cum[lo]) / seg;
  tmp.copy(a).lerp(b, t);
  out.x = tmp.x; out.z = tmp.y; out.a = Math.atan2(b.x - a.x, b.y - a.y);
  return out;
}
function arc(cx: number, cz: number, r: number, a0: number, a1: number, n = 16): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.sin(a) * r, cz + Math.cos(a) * r]; });
}

/* Réseau de voies (circulation à droite) */
function buildLanes(): { path: Path; edge: boolean }[] {
  const L = 168, lanes: { path: Path; edge: boolean }[] = [];
  for (const a of AVENUES) {
    if (a === 0) continue;
    lanes.push({ path: makePath([[a - 3, -L], [a - 3, L]]), edge: true }, { path: makePath([[a + 3, L], [a + 3, -L]]), edge: true });
    lanes.push({ path: makePath([[-L, a + 3], [L, a + 3]]), edge: true }, { path: makePath([[L, a - 3], [-L, a - 3]]), edge: true });
  }
  // grands boulevards traversant le rond-point (anneau à 12,5 m)
  const r = 12.5, k = Math.asin(3 / r);
  lanes.push({ path: makePath([[-3, -L], [-3, -12], ...arc(0, 0, r, Math.PI + k, 2 * Math.PI - k), [-3, 12], [-3, L]]), edge: true });
  lanes.push({ path: makePath([[3, L], [3, 12], ...arc(0, 0, r, k, Math.PI - k), [3, -12], [3, -L]]), edge: true });
  lanes.push({ path: makePath([[-L, 3], [-12, 3], ...arc(0, 0, r, -Math.PI / 2 + k, Math.PI / 2 - k), [12, 3], [L, 3]]), edge: true });
  lanes.push({ path: makePath([[L, -3], [12, -3], ...arc(0, 0, r, Math.PI / 2 + k, (3 * Math.PI) / 2 - k), [-12, -3], [-L, -3]]), edge: true });
  // rond-point (boucle)
  lanes.push({ path: makePath(arc(0, 0, r, 0, 2 * Math.PI, 40), false), edge: false });
  // périphérie
  OUTER_ROADS.forEach(([x1, z1, x2, z2, w]) => { const o = w / 4; const vert = x1 === x2;
    lanes.push({ path: makePath(vert ? [[x1 - o, z1], [x2 - o, z2]] : [[x1, z1 + o], [x2, z2 + o]]), edge: true });
    lanes.push({ path: makePath(vert ? [[x2 + o, z2], [x1 + o, z1]] : [[x2, z2 - o], [x1, z1 - o]]), edge: true }); });
  return lanes;
}

const CAR_PALETTE = ["#b3141c", "#1d4ed8", "#e8e8e8", "#151515", "#6b7280", "#0f766e", "#d4af37", "#f59e0b", "#7c3aed", "#1f2937", "#f3f4f6", "#991b1b"];
const dummy = new THREE.Object3D();

export function Cars() {
  const q = useCity(s => s.quality);
  const M = mats();
  const lanes = useMemo(buildLanes, []);
  const density = q === "low" ? 0.012 : q === "medium" ? 0.022 : 0.032;
  const cars = useMemo(() => {
    const R = rng(1234); const out: { lane: number; off: number; speed: number; color: number; kind: number }[] = [];
    lanes.forEach((l, i) => {
      const n = Math.max(l.edge ? 1 : 3, Math.round(l.path.len * density));
      const speed = l.edge ? 9 + R() * 6 : 7;
      for (let k = 0; k < n; k++) out.push({ lane: i, off: (k / n) * l.path.len + R() * 4, speed, color: Math.floor(R() * CAR_PALETTE.length), kind: R() < 0.08 ? 1 : R() < 0.12 ? 2 : 0 });
    });
    return out;
  }, [lanes, density]);
  const N = cars.length;
  const body = useRef<THREE.InstancedMesh>(null), cabin = useRef<THREE.InstancedMesh>(null), head = useRef<THREE.InstancedMesh>(null), tail = useRef<THREE.InstancedMesh>(null);
  const bodyMat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.6 }), []);
  const bodyGeo = useMemo(() => { const g = new THREE.BoxGeometry(1.9, 0.75, 4.3); g.translate(0, 0.62, 0); return g; }, []);
  const cabGeo = useMemo(() => { const g = new THREE.BoxGeometry(1.7, 0.6, 2.2); g.translate(0, 1.27, -0.2); return g; }, []);
  useLayoutEffect(() => {
    const c = new THREE.Color();
    cars.forEach((car, i) => { c.set(car.kind === 1 ? "#f5c518" : car.kind === 2 ? "#ffffff" : CAR_PALETTE[car.color]); body.current?.setColorAt(i, c); });
    if (body.current?.instanceColor) body.current.instanceColor.needsUpdate = true;
  }, [cars]);
  const s = useMemo(() => ({ x: 0, z: 0, a: 0 }), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (!body.current || !cabin.current || !head.current || !tail.current) return;
    for (let i = 0; i < N; i++) {
      const car = cars[i]; const l = lanes[car.lane];
      sample(l.path, car.off + t * car.speed, s);
      dummy.position.set(s.x, 0.05, s.z); dummy.rotation.set(0, s.a, 0); dummy.scale.set(1, car.kind === 2 ? 1.25 : 1, car.kind === 2 ? 1.5 : 1); dummy.updateMatrix();
      body.current.setMatrixAt(i, dummy.matrix); cabin.current.setMatrixAt(i, dummy.matrix);
      const sin = Math.sin(s.a), cos = Math.cos(s.a);
      for (let k = 0; k < 2; k++) {
        const side = k ? 0.6 : -0.6;
        dummy.scale.set(1, 1, 1);
        dummy.position.set(s.x + sin * 2.16 + cos * side, 0.72, s.z + cos * 2.16 - sin * side); dummy.updateMatrix(); head.current.setMatrixAt(i * 2 + k, dummy.matrix);
        dummy.position.set(s.x - sin * 2.16 + cos * side, 0.78, s.z - cos * 2.16 - sin * side); dummy.updateMatrix(); tail.current.setMatrixAt(i * 2 + k, dummy.matrix);
      }
    }
    body.current.instanceMatrix.needsUpdate = true; cabin.current.instanceMatrix.needsUpdate = true; head.current.instanceMatrix.needsUpdate = true; tail.current.instanceMatrix.needsUpdate = true;
  });
  const lightGeo = cachedGeo("carlight", () => new THREE.BoxGeometry(0.42, 0.2, 0.08));
  return (<group key={N}>
    <instancedMesh ref={body} args={[bodyGeo, bodyMat, N]} frustumCulled={false} />
    <instancedMesh ref={cabin} args={[cabGeo, M.glass, N]} frustumCulled={false} />
    <instancedMesh ref={head} args={[lightGeo, M.whiteLight, N * 2]} frustumCulled={false} />
    <instancedMesh ref={tail} args={[lightGeo, M.redLight, N * 2]} frustumCulled={false} />
  </group>);
}

/* Piétons qui font le tour des îlots */
export function Pedestrians() {
  const q = useCity(s => s.quality);
  const count = q === "low" ? 50 : q === "medium" ? 120 : 200;
  const peds = useMemo(() => {
    const R = rng(99); const e = 18.7;
    return Array.from({ length: count }, () => {
      const cx = CENTERS[Math.floor(R() * 6)], cz = CENTERS[Math.floor(R() * 6)];
      const path = makePath([[cx - e, cz - e], [cx + e, cz - e], [cx + e, cz + e], [cx - e, cz + e]], true);
      return { path, off: R() * path.len, speed: (R() < 0.5 ? -1 : 1) * (1.1 + R() * 0.6), h: 0.9 + R() * 0.2, c: Math.floor(R() * 8), ph: R() * 10 };
    });
  }, [count]);
  const body = useRef<THREE.InstancedMesh>(null), head = useRef<THREE.InstancedMesh>(null);
  const bodyGeo = cachedGeo("pedbody", () => { const g = new THREE.CapsuleGeometry(0.28, 0.9, 3, 8); g.translate(0, 0.75, 0); return g; });
  const bodyMat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.8 }), []);
  const skin = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c99a78", roughness: 0.7 }), []);
  useLayoutEffect(() => {
    const pal = ["#1f2937", "#7f1d1d", "#1e3a8a", "#065f46", "#d4af37", "#e5e7eb", "#6d28d9", "#78350f"].map(c => new THREE.Color(c));
    peds.forEach((p, i) => body.current?.setColorAt(i, pal[p.c]));
    if (body.current?.instanceColor) body.current.instanceColor.needsUpdate = true;
  }, [peds]);
  const s = useMemo(() => ({ x: 0, z: 0, a: 0 }), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime; if (!body.current || !head.current) return;
    peds.forEach((p, i) => {
      sample(p.path, p.off + t * p.speed, s);
      const bob = Math.abs(Math.sin(t * 6 + p.ph)) * 0.06;
      dummy.position.set(s.x, 0.32 + bob, s.z); dummy.rotation.set(0, s.a, 0); dummy.scale.set(1, p.h, 1); dummy.updateMatrix(); body.current!.setMatrixAt(i, dummy.matrix);
      dummy.position.set(s.x, 0.32 + bob + 1.62 * p.h, s.z); dummy.scale.setScalar(0.42); dummy.updateMatrix(); head.current!.setMatrixAt(i, dummy.matrix);
    });
    body.current.instanceMatrix.needsUpdate = true; head.current.instanceMatrix.needsUpdate = true;
  });
  return (<group key={count}>
    <instancedMesh ref={body} args={[bodyGeo, bodyMat, count]} frustumCulled={false} />
    <instancedMesh ref={head} args={[unitSphere(8), skin, count]} frustumCulled={false} />
  </group>);
}

/* Train de voyageurs */
export function Train() {
  const M = mats();
  const ref = useRef<THREE.Group>(null);
  const red = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c8102e", roughness: 0.4, metalness: 0.5 }), []);
  useFrame(({ clock }) => { if (ref.current) { const T = 50, u = (clock.elapsedTime % T) / T; ref.current.position.x = -480 + u * 960; } });
  return (<group ref={ref} position={[0, 0, RAIL_Z]}>
    {[0, 1, 2, 3, 4].map(i => <group key={i} position={[-i * 20.5, 0, 0]}>
      <Bx p={[0, 2.6, 0]} s={[20, 3.8, 3.1]} m={i === 0 ? red : M.white} shadow={false} />
      <Bx p={[0, 2.95, 0]} s={[18.4, 1.1, 3.16]} m={M.windowWarm} shadow={false} />
      <Bx p={[0, 1.55, 0]} s={[20.02, 0.4, 3.14]} m={red} shadow={false} />
      <Bx p={[0, 4.65, 0]} s={[19, 0.3, 2.6]} m={M.metal} shadow={false} />
    </group>)}
    <Bx p={[10.05, 2.4, 0]} s={[0.1, 0.4, 2.2]} m={M.whiteLight} shadow={false} />
  </group>);
}

/** Petits bateaux sur le lac (décor) */
export function Boats() {
  const M = mats();
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (ref.current) { const t = clock.elapsedTime * 0.05; ref.current.position.set(-300 + Math.cos(t) * 45, 0.3, 270 + Math.sin(t) * 40); ref.current.rotation.y = -t; } });
  return <group ref={ref}><Bx p={[0, 0.5, 0]} s={[2.4, 1, 7]} m={M.white} shadow={false} /><Bx p={[0, 1.4, -0.5]} s={[1.6, 0.9, 2.4]} m={M.navy} shadow={false} /></group>;
}

export { unitBox };
