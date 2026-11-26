"use client";
// Scène 3D : ciel de fin de journée, lumières, caméra, effets et contenu de la ville.
// Ce composant n'est chargé que côté client (voir CityExperience : next/dynamic avec ssr:false).
import * as THREE from "three";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, MapControls, PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import type { MapControls as MapControlsImpl } from "three-stdlib";
import type { CityBuilding } from "@/lib/city/types";
import { BOUNDS } from "@/lib/city/layout";
import { cityStore, useCity, type Quality } from "@/lib/city/store";
import Ground from "./Ground";
import Buildings, { HoverMarker, PropertyMarkers } from "./Buildings";
import { LabelProjector } from "./labels";
import { RoadMarkings, StreetFurniture, TrafficLights } from "./props";
import { Boats, Cars, Pedestrians, Train } from "./Traffic";

export const HOME_VIEW = { pos: new THREE.Vector3(62, 150, 118), target: new THREE.Vector3(0, 0, -4) };
const CAM_KEY = "class-city-camera";

/* Ciel dégradé crépusculaire */
function Sky() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color("#0b1030") }, mid: { value: new THREE.Color("#3b2c5c") }, horizon: { value: new THREE.Color("#ff9a62") }, sunDir: { value: new THREE.Vector3(-0.85, 0.1, 0.5).normalize() } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunDir; varying vec3 vP;
      void main(){ float h = clamp(vP.y, -0.2, 1.0);
        vec3 c = mix(horizon, mid, smoothstep(0.0, 0.18, h)); c = mix(c, top, smoothstep(0.15, 0.7, h));
        float s = max(dot(vP, sunDir), 0.0); c += vec3(1.0,0.55,0.25) * pow(s, 12.0) * 0.9 + vec3(1.0,0.8,0.5) * pow(s, 400.0) * 2.0;
        c = mix(c, horizon * 0.55, smoothstep(0.0, -0.2, h));
        gl_FragColor = vec4(c, 1.0); }`,
  }), []);
  return <mesh material={mat} scale={1800} renderOrder={-1}><sphereGeometry args={[1, 32, 16]} /></mesh>;
}

/* Étoiles discrètes */
function Stars() {
  const geo = useMemo(() => {
    const n = 600, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, y = 0.25 + Math.random() * 0.75, r = 1600; const k = Math.sqrt(1 - y * y); p.set([Math.cos(a) * k * r, y * r, Math.sin(a) * k * r], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); return g;
  }, []);
  return <points geometry={geo}><pointsMaterial size={2} sizeAttenuation={false} color="#ffffff" transparent opacity={0.7} fog={false} /></points>;
}

/* Ombres calculées une seule fois (la ville est statique) : coût quasi nul par image */
function StaticShadows() {
  const gl = useThree(s => s.gl);
  useEffect(() => {
    gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true;
    const t1 = setTimeout(() => { gl.shadowMap.needsUpdate = true; }, 400), t2 = setTimeout(() => { gl.shadowMap.needsUpdate = true; }, 1500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [gl]);
  return null;
}

/* Caméra : vol vers un bâtiment avant d'y entrer, recentrage, limites de déplacement */
function CameraRig({ list, controls }: { list: CityBuilding[]; controls: React.RefObject<MapControlsImpl | null> }) {
  const { camera } = useThree();
  const entering = useCity(s => s.entering);
  const resetTick = useCity(s => s.resetTick);
  const goal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  useEffect(() => {
    if (!entering) return;
    const b = list.find(x => x.id === entering); if (!b) return;
    const dir = new THREE.Vector3(Math.sin(b.rot), 0, Math.cos(b.rot));
    goal.current = { target: new THREE.Vector3(b.x, Math.min(b.h, 40) * 0.3, b.z).addScaledVector(dir, b.d / 2), pos: new THREE.Vector3(b.x, 16, b.z).addScaledVector(dir, b.d / 2 + 30) };
  }, [entering, list]);
  useEffect(() => { if (resetTick) { const k = window.innerWidth < window.innerHeight ? 1.7 : 1; goal.current = { pos: HOME_VIEW.target.clone().lerp(HOME_VIEW.pos, k), target: HOME_VIEW.target.clone() }; } }, [resetTick]);
  useFrame((_, dt) => {
    const c = controls.current; if (!c) return;
    // limites de la zone de jeu
    const t = c.target;
    const cx = THREE.MathUtils.clamp(t.x, BOUNDS.minX, BOUNDS.maxX), cz = THREE.MathUtils.clamp(t.z, BOUNDS.minZ, BOUNDS.maxZ);
    if (cx !== t.x || cz !== t.z) { const dx = cx - t.x, dz = cz - t.z; t.x = cx; t.z = cz; camera.position.x += dx; camera.position.z += dz; }
    if (t.y !== 0 && !goal.current) t.y = THREE.MathUtils.damp(t.y, 0, 4, dt);
    if (camera.position.y < 6) camera.position.y = 6;
    const g = goal.current; if (!g) return;
    const k = entering ? 3.2 : 4;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, g.pos.x, k, dt); camera.position.y = THREE.MathUtils.damp(camera.position.y, g.pos.y, k, dt); camera.position.z = THREE.MathUtils.damp(camera.position.z, g.pos.z, k, dt);
    t.x = THREE.MathUtils.damp(t.x, g.target.x, k, dt); t.y = THREE.MathUtils.damp(t.y, g.target.y, k, dt); t.z = THREE.MathUtils.damp(t.z, g.target.z, k, dt);
    c.update();
    if (!entering && camera.position.distanceTo(g.pos) < 1 && t.distanceTo(g.target) < 0.5) goal.current = null;
  });
  // mémorise la vue pour le retour depuis une activité
  useEffect(() => () => {
    const c = controls.current; if (!c) return;
    try { sessionStorage.setItem(CAM_KEY, JSON.stringify({ p: camera.position.toArray(), t: c.target.toArray() })); } catch { /* stockage indisponible */ }
  }, [camera, controls]);
  return null;
}

function Ready() {
  const n = useRef(0);
  useFrame(() => { n.current++; if (n.current === 3) cityStore.set({ ready: true }); });
  return null;
}

const DPR: Record<Quality, [number, number]> = { low: [0.8, 1.1], medium: [1, 1.5], high: [1, 2] };

export default function CityCanvas({ list }: { list: CityBuilding[] }) {
  const quality = useCity(s => s.quality);
  const controls = useRef<MapControlsImpl>(null);
  const shadows = quality !== "low";
  const initial = useMemo(() => {
    try { const s = JSON.parse(sessionStorage.getItem(CAM_KEY) ?? "null"); if (s?.p && s?.t) return { pos: new THREE.Vector3(...s.p), target: new THREE.Vector3(...s.t) }; } catch { /* rien */ }
    // écrans étroits (mobile en portrait) : on recule la caméra pour voir toute la place centrale
    const k = typeof window !== "undefined" && window.innerWidth < window.innerHeight ? 1.7 : 1;
    return { pos: HOME_VIEW.target.clone().lerp(HOME_VIEW.pos, k), target: HOME_VIEW.target.clone() };
  }, []);
  const entering = useCity(s => s.entering);
  return (
    <Canvas
      shadows={shadows ? { type: THREE.PCFSoftShadowMap } : false}
      dpr={DPR[quality]}
      camera={{ position: initial.pos.toArray(), fov: 42, near: 1, far: 4000 }}
      gl={{ antialias: quality !== "high", powerPreference: "high-performance", stencil: false }}
      onCreated={({ gl, scene }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 0.95; scene.fog = new THREE.Fog("#3a2f4f", 380, 1500); }}
      onPointerMissed={() => cityStore.set({ selected: null })}
    >
      <PerformanceMonitor flipflops={2} onDecline={() => { const s = cityStore.get(); if (s.autoQuality && s.quality !== "low") cityStore.set({ quality: s.quality === "high" ? "medium" : "low" }); }} />
      <Sky />
      <Stars />
      <hemisphereLight args={["#5a6a9a", "#2a1d18", 0.45]} />
      <ambientLight intensity={0.08} color="#ffd9b0" />
      <directionalLight
        position={[-260, 150, 150]} intensity={2.6} color="#ffa76a" castShadow={shadows}
        shadow-mapSize={quality === "high" ? [4096, 4096] : [2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.6}
        shadow-camera-left={-280} shadow-camera-right={280} shadow-camera-top={280} shadow-camera-bottom={-280} shadow-camera-near={10} shadow-camera-far={900}
      />
      <directionalLight position={[200, 80, -200]} intensity={0.35} color="#7f9cff" />
      <Environment resolution={128} frames={1}>
        <Lightformer form="ring" intensity={3} color="#ff9a62" position={[-60, 4, 30]} scale={[60, 8, 1]} />
        <Lightformer intensity={1.2} color="#6d7bd1" position={[0, 60, 0]} rotation-x={Math.PI / 2} scale={[200, 200, 1]} />
        <Lightformer intensity={1.6} color="#ffd59a" position={[60, 6, -40]} scale={[40, 4, 1]} />
        <Lightformer intensity={0.8} color="#ffffff" position={[0, 10, 80]} scale={[60, 6, 1]} />
      </Environment>

      <Suspense fallback={null}>
        <Ground />
        <RoadMarkings />
        <StreetFurniture />
        <TrafficLights />
        <Buildings list={list} />
        <Cars />
        <Pedestrians />
        <Train />
        <Boats />
        <HoverMarker list={list} />
        <LabelProjector list={list} />
        <PropertyMarkers list={list} />
      </Suspense>

      <MapControls
        ref={controls} makeDefault target={initial.target.toArray()} enabled={!entering}
        enableDamping dampingFactor={0.08} minDistance={28} maxDistance={460}
        maxPolarAngle={1.32} minPolarAngle={0.18} screenSpacePanning={false} zoomSpeed={0.9} panSpeed={1.1} rotateSpeed={0.6}
      />
      <CameraRig list={list} controls={controls} />
      {shadows && <StaticShadows />}
      <Ready />
      {quality === "high" && (
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.85} radius={0.7} />
          <Vignette eskil={false} offset={0.25} darkness={0.55} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
