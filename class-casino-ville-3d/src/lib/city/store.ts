"use client";
// Petit store partagé entre la scène 3D (Canvas) et l'interface HTML, sans dépendance externe.
import { useSyncExternalStore } from "react";
import type { CityBuilding } from "./types";

export type Quality = "low" | "medium" | "high";

export interface CityState {
  hover: string | null;
  selected: string | null;
  /** bâtiment vers lequel la caméra vole avant d'entrer */
  entering: string | null;
  realEstate: boolean;
  quality: Quality;
  autoQuality: boolean;
  ready: boolean;
  /** incrémenté pour demander un recentrage de la caméra */
  resetTick: number;
}

let state: CityState = { hover: null, selected: null, entering: null, realEstate: false, quality: "medium", autoQuality: true, ready: false, resetTick: 0 };
const subs = new Set<() => void>();

export const cityStore = {
  get: () => state,
  set(patch: Partial<CityState>) {
    state = { ...state, ...patch };
    subs.forEach(f => f());
  },
  subscribe(f: () => void) {
    subs.add(f);
    return () => { subs.delete(f); };
  },
};

export function useCity<T>(sel: (s: CityState) => T): T {
  return useSyncExternalStore(cityStore.subscribe, () => sel(state), () => sel(state));
}

/** Détection initiale du niveau de détail selon l'appareil */
export function detectQuality(): Quality {
  if (typeof window === "undefined") return "medium";
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent) || window.matchMedia("(pointer: coarse)").matches;
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 4;
  if (mobile) return cores >= 8 && mem >= 6 ? "medium" : "low";
  if (cores >= 8 && mem >= 8) return "high";
  return cores >= 4 ? "medium" : "low";
}

/** Clic sur un bâtiment : entrée animée pour les établissements jouables, fiche sinon */
export function onBuildingClick(b: CityBuilding) {
  if (state.entering) return;
  if (b.kind === "main" && b.href) cityStore.set({ selected: b.id, entering: b.id });
  else cityStore.set({ selected: b.id });
}

/** Positions écran des étiquettes (écrites par la scène 3D, lues par l'interface HTML) */
export const screenPos = new Map<string, { x: number; y: number; on: boolean }>();

export const labelHeight = (b: CityBuilding) => b.archetype === "casino" ? 66 : b.archetype === "bank" ? 54 : b.archetype === "sportsbook" ? 24 : b.archetype === "cardshop" ? 22 : b.archetype === "airport" || b.archetype === "windFarm" ? 40 : Math.min(b.h, 120) + 6;
