"use client";
// Étiquettes HTML projetées depuis la scène 3D (sans drei <Html>, pour un démontage propre lors des navigations).
import * as THREE from "three";
import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { CityBuilding } from "@/lib/city/types";
import { labelHeight, screenPos, useCity } from "@/lib/city/store";

/** À placer dans le Canvas : calcule la position à l'écran des bâtiments suivis */
export function LabelProjector({ list }: { list: CityBuilding[] }) {
  const { camera, size } = useThree();
  const hover = useCity(s => s.hover);
  const tracked = useMemo(() => list.filter(b => b.kind === "main" || b.id === hover), [list, hover]);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    for (const b of tracked) {
      v.set(b.x, labelHeight(b), b.z).project(camera);
      const on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      screenPos.set(b.id, { x: (v.x * 0.5 + 0.5) * size.width, y: (-v.y * 0.5 + 0.5) * size.height, on });
    }
  });
  return null;
}

