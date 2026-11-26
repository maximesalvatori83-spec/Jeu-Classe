"use client";
// Rendu de tous les bâtiments du registre + interactions (survol, clic).
import * as THREE from "three";
import { memo, useMemo, useRef, type ComponentType } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import type { Archetype, CityBuilding } from "@/lib/city/types";
import { cityStore, onBuildingClick, useCity } from "@/lib/city/store";
import { cachedGeo, mats, unitBox } from "./materials";
import { Bank, Casino, CardShop, Sportsbook } from "./landmarks";
import * as A from "./archetypes";

const RENDER: Record<Archetype, ComponentType<{ b: CityBuilding }>> = {
  casino: Casino, bank: Bank, sportsbook: Sportsbook, cardshop: CardShop,
  tower: A.Tower, setback: A.Setback, roundTower: A.RoundTower, bourse: A.Bourse,
  villa: A.Villa, house: A.House, smallHouse: A.SmallHouse, apartments: A.Apartments,
  supermarket: A.Supermarket, restaurant: A.Restaurant, cafe: A.Cafe, fastfood: A.FastFood, boutique: A.Boutique, electronics: A.Electronics, mall: A.Mall, hotel: A.Hotel,
  dealership: A.Dealership, garage: A.Garage, gasStation: A.GasStation,
  hospital: A.Hospital, fireStation: A.FireStation, police: A.Police, school: A.School, university: A.University, cityHall: A.CityHall, library: A.Library, courthouse: A.Courthouse,
  station: A.Station, airport: A.Airport,
  stadium: A.Stadium, gym: A.Gym, cinema: A.Cinema, theater: A.Theater, concertHall: A.ConcertHall, amusementPark: A.AmusementPark, park: A.Park, pool: A.Pool, circuit: A.Circuit, museum: A.Museum, church: A.Church,
  factory: A.Factory, warehouse: A.Warehouse, logistics: A.Logistics, powerPlant: A.PowerPlant, construction: A.Construction, dataCenter: A.DataCenter, parking: A.Parking, tvTower: A.TvTower, windFarm: A.WindFarm,
};

/** Hauteur de la zone cliquable (les très grandes emprises restent basses pour ne pas gêner) */
const hitHeight = (b: CityBuilding) => (b.archetype === "airport" || b.archetype === "windFarm" || b.archetype === "circuit" ? 12 : b.archetype === "park" ? 8 : Math.max(b.h, 6));

const BuildingNode = memo(function BuildingNode({ b }: { b: CityBuilding }) {
  const Comp = RENDER[b.archetype];
  const lit = useCity(s => s.hover === b.id || s.selected === b.id);
  const inner = useRef<THREE.Group>(null);
  const k = useRef(1);
  useFrame((_, dt) => {
    const target = lit ? 1.018 : 1;
    if (Math.abs(k.current - target) < 0.0005 || !inner.current) return;
    k.current = THREE.MathUtils.damp(k.current, target, 10, dt);
    inner.current.scale.set(k.current, k.current, k.current);
  });
  const hh = hitHeight(b);
  const events = {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); cityStore.set({ hover: b.id }); document.body.style.cursor = "pointer"; },
    onPointerOut: () => { if (cityStore.get().hover === b.id) cityStore.set({ hover: null }); document.body.style.cursor = ""; },
    onClick: (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (e.delta > 6) return; onBuildingClick(b); },
  };
  return (
    <group position={[b.x, 0, b.z]} rotation={[0, b.rot, 0]}>
      <group ref={inner}><Comp b={b} /></group>
      <mesh geometry={unitBox()} material={mats().invisible} position={[0, hh / 2, 0]} scale={[b.w, hh, b.d]} {...events} />
    </group>
  );
});

export default function Buildings({ list }: { list: CityBuilding[] }) {
  return <>{list.map(b => <BuildingNode key={b.id} b={b} />)}</>;
}

/* Anneau lumineux au sol sous le bâtiment survolé + étiquette */
export function HoverMarker({ list }: { list: CityBuilding[] }) {
  const hover = useCity(s => s.hover);
  const selected = useCity(s => s.selected);
  const id = hover ?? selected;
  const b = useMemo(() => list.find(x => x.id === id) ?? null, [list, id]);
  const ring = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd166").multiplyScalar(2), transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }); return m; }, []);
  const geo = cachedGeo("hoverRing", () => new THREE.RingGeometry(0.9, 1, 64));
  useFrame(({ clock }) => { if (ring.current) { mat.opacity = 0.55 + Math.sin(clock.elapsedTime * 4) * 0.3; } });
  if (!b) return null;
  const r = Math.hypot(b.w, b.d) / 2 + 2;
  const color = b.kind === "main" ? "#ffd166" : b.kind === "buyable" ? (b.status === "disponible" ? "#38f28a" : "#ff6b6b") : "#9fd3ff";
  mat.color.set(color).multiplyScalar(2);
  return (<group position={[b.x, 0, b.z]}>
    <mesh ref={ring} geometry={geo} material={mat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.5, 0]} scale={[r, r, 1]} />
  </group>);
}

/* Marqueurs immobiliers (vue « Immobilier ») */
export function PropertyMarkers({ list }: { list: CityBuilding[] }) {
  const on = useCity(s => s.realEstate);
  const items = useMemo(() => list.filter(b => b.kind === "buyable"), [list]);
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  const geo = cachedGeo("octa", () => new THREE.OctahedronGeometry(1.6, 0));
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const m = ref.current; if (!m || !on) return;
    const c = new THREE.Color();
    items.forEach((b, i) => {
      const y = Math.min(b.h, 120) + 6 + Math.sin(clock.elapsedTime * 2 + i) * 0.8;
      dummy.position.set(b.x, y, b.z); dummy.rotation.set(0, clock.elapsedTime + i, 0); dummy.scale.set(1, 1.6, 1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
      c.set(b.status === "disponible" ? "#38f28a" : b.status === "achete" ? "#ff6b6b" : "#ffb020").multiplyScalar(2); m.setColorAt(i, c);
    });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  if (!on) return null;
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} frustumCulled={false} />;
}
