// Plan de la ville : grille de 6 x 6 îlots séparés par des avenues.
export const ROAD = 12; // largeur d'une avenue
export const BLOCK = 40; // côté d'un îlot (trottoirs compris)
export const PITCH = ROAD + BLOCK; // 52
export const AVENUES = [-156, -104, -52, 0, 52, 104, 156];
export const CENTERS = [-130, -78, -26, 26, 78, 130];
export const CORE = 162; // demi-largeur du centre-ville bitumé
export const ROUNDABOUT_R = 9;

/** Limites de déplacement de la caméra (cible) */
export const BOUNDS = { minX: -270, maxX: 330, minZ: -330, maxZ: 300 };

/** Routes hors grille (périphérie) : [x1, z1, x2, z2, largeur] */
export const OUTER_ROADS: [number, number, number, number, number][] = [
  [-202, -160, -202, 160, 8], // allée des villas
  [-202, -156, -162, -156, 8],
  [-202, 156, -162, 156, 8],
  [-200, 205, 200, 205, 10], // route industrielle
  [-52, 162, -52, 205, 10],
  [52, 162, 52, 205, 10],
  [-180, -197, 200, -197, 10], // route des loisirs
  [-104, -197, -104, -162, 10],
  [104, -197, 104, -162, 10],
  [162, 0, 196, 0, 10], // accès aéroport
];

/** Voie ferrée (gare au nord-ouest) */
export const RAIL_Z = -173;

export function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Orientation pour que la façade (+z local) regarde le point (tx, tz) */
export const faceTo = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);
