// Matériaux et textures procédurales partagés (générés une seule fois, côté client).
// Aucun fichier externe : les façades, enseignes et sols sont dessinés dans des <canvas>.
import * as THREE from "three";
import type { FacadeStyle } from "@/lib/city/types";
import { rng } from "@/lib/city/layout";

const SRGB = THREE.SRGBColorSpace;

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!] as const;
}
function tex(c: HTMLCanvasElement, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = SRGB;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/* ------------------------------------------------------------------ */
/* Façades : une tuile = 8 travées x 8 étages, fenêtres allumées aléatoirement */
/* ------------------------------------------------------------------ */
interface FacadeDef {
  wall: string; glass: string; glass2: string; lit: string[]; litP: number;
  bayW: number; floorH: number; win: [number, number, number, number];
  mullion?: string; band?: string; rough: number; metal: number; sill?: string; blinds?: boolean;
}
export const FACADES: Record<FacadeStyle, FacadeDef> = {
  glassBlue: { wall: "#1c2a3a", glass: "#20384f", glass2: "#3d6488", lit: ["#ffe2a8", "#fff3d6", "#cfe6ff"], litP: 0.42, bayW: 3, floorH: 3.6, win: [0.04, 0.12, 0.96, 0.96], mullion: "#0e161f", band: "#152230", rough: 0.12, metal: 0.65 },
  glassTeal: { wall: "#16302e", glass: "#1d4a47", glass2: "#3f7f78", lit: ["#fff0c4", "#d8fff5", "#ffe0a0"], litP: 0.38, bayW: 3, floorH: 3.6, win: [0.04, 0.1, 0.96, 0.96], mullion: "#0b1a19", band: "#102624", rough: 0.12, metal: 0.6 },
  glassGold: { wall: "#5a4118", glass: "#7a5a26", glass2: "#d9ad5c", lit: ["#ffd98a", "#fff1c9", "#ffcc70"], litP: 0.62, bayW: 3, floorH: 3.6, win: [0.04, 0.12, 0.96, 0.96], mullion: "#24190a", band: "#2d200e", rough: 0.15, metal: 0.75 },
  glassDark: { wall: "#101216", glass: "#1a1e26", glass2: "#3a4252", lit: ["#fff2cf", "#d6e4ff"], litP: 0.36, bayW: 3, floorH: 3.6, win: [0.05, 0.12, 0.95, 0.96], mullion: "#07080a", band: "#0b0d10", rough: 0.1, metal: 0.7 },
  office: { wall: "#9b9890", glass: "#26323e", glass2: "#4d6273", lit: ["#fff0cc", "#f7f7ff", "#ffe2a0"], litP: 0.45, bayW: 3.2, floorH: 3.6, win: [0.06, 0.34, 0.94, 0.9], band: "#86837c", rough: 0.8, metal: 0.05, blinds: true },
  brick: { wall: "#7a3b2a", glass: "#1f2630", glass2: "#3a4654", lit: ["#ffc978", "#ffdca0", "#ffb860"], litP: 0.5, bayW: 3.4, floorH: 3.2, win: [0.26, 0.28, 0.74, 0.86], sill: "#c9b8a2", rough: 0.92, metal: 0, blinds: true },
  stone: { wall: "#cdbfa5", glass: "#222a33", glass2: "#465260", lit: ["#ffd894", "#ffe9bf", "#ffc770"], litP: 0.48, bayW: 3.4, floorH: 3.8, win: [0.24, 0.22, 0.76, 0.86], sill: "#e6dcc8", rough: 0.85, metal: 0, blinds: true },
  whiteModern: { wall: "#d6d0c4", glass: "#24303a", glass2: "#566a7a", lit: ["#fff1d0", "#ffe2a8", "#e4f0ff"], litP: 0.46, bayW: 3.6, floorH: 3.2, win: [0.08, 0.2, 0.7, 0.92], band: "#d4d0c6", rough: 0.7, metal: 0.05 },
  plaster: { wall: "#d8c7a8", glass: "#262b33", glass2: "#4b5562", lit: ["#ffcf84", "#ffe3ac", "#fff1d4"], litP: 0.52, bayW: 3.2, floorH: 3, win: [0.28, 0.3, 0.72, 0.84], sill: "#b9a687", rough: 0.9, metal: 0, blinds: true },
  industrial: { wall: "#7b8288", glass: "#2b333b", glass2: "#4a5560", lit: ["#f2f6ff", "#fff0cc"], litP: 0.3, bayW: 4, floorH: 5, win: [0.1, 0.62, 0.9, 0.86], band: "#6e757b", rough: 0.6, metal: 0.4 },
};

function drawFacade(style: FacadeStyle, variant: number) {
  const f = FACADES[style];
  const N = 8, S = 64, R = rng(style.length * 977 + variant * 131 + 7);
  const [c, g] = canvas(N * S, N * S);
  const [ce, ge] = canvas(N * S, N * S);
  g.fillStyle = f.wall; g.fillRect(0, 0, N * S, N * S);
  // légère texture de matériau
  for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(${R() > 0.5 ? "255,255,255" : "0,0,0"},${0.02 + R() * 0.03})`; g.fillRect(R() * 512, R() * 512, 1 + R() * 3, 1 + R() * 3); }
  ge.fillStyle = "#000"; ge.fillRect(0, 0, N * S, N * S);
  for (let fl = 0; fl < N; fl++) {
    // bandeau d'étage
    if (f.band) { g.fillStyle = f.band; g.fillRect(0, fl * S, N * S, S * 0.1); }
    const floorLit = R() < 0.18 ? 0.1 : R() < 0.2 ? 0.9 : f.litP; // étages entiers éteints / allumés
    for (let b = 0; b < N; b++) {
      const [x0, y0, x1, y1] = f.win;
      const X = b * S + x0 * S, Y = fl * S + (1 - y1) * S, W = (x1 - x0) * S, H = (y1 - y0) * S;
      const grd = g.createLinearGradient(X, Y, X + W, Y + H);
      grd.addColorStop(0, f.glass2); grd.addColorStop(0.55, f.glass); grd.addColorStop(1, f.glass);
      g.fillStyle = grd; g.fillRect(X, Y, W, H);
      const lit = R() < floorLit;
      if (lit) {
        const col = f.lit[Math.floor(R() * f.lit.length)];
        const k = 0.55 + R() * 0.45;
        ge.globalAlpha = k; ge.fillStyle = col; ge.fillRect(X, Y, W, H);
        // intérieur : plafond plus clair, silhouettes, stores
        ge.globalAlpha = k * 0.5; ge.fillStyle = "#000"; ge.fillRect(X, Y + H * 0.72, W, H * 0.28);
        if (f.blinds && R() < 0.5) { ge.globalAlpha = 0.6; ge.fillRect(X, Y, W, H * (0.15 + R() * 0.5)); }
        if (R() < 0.25) { ge.globalAlpha = 0.7; ge.fillRect(X + W * R() * 0.7, Y + H * 0.35, W * 0.08, H * 0.6); }
        ge.globalAlpha = 1;
        g.globalAlpha = 0.6; g.fillStyle = col; g.fillRect(X, Y, W, H); g.globalAlpha = 1;
      } else if (f.blinds && R() < 0.3) { g.fillStyle = "rgba(220,210,190,.25)"; g.fillRect(X, Y, W, H * 0.4); }
      if (f.mullion) { g.fillStyle = f.mullion; g.fillRect(X + W / 2 - 1, Y, 2, H); g.fillRect(X, Y + H * 0.5, W, 1); }
      if (f.sill) { g.fillStyle = f.sill; g.fillRect(X - 3, Y + H, W + 6, 4); g.fillRect(X - 2, Y - 4, W + 4, 3); }
    }
  }
  // coin (u≈0, v≈0) laissé couleur mur : sert aux faces haut/bas des volumes
  g.fillStyle = f.wall; g.fillRect(0, N * S - 6, 6, 6); ge.fillStyle = "#000"; ge.fillRect(0, N * S - 6, 6, 6);
  return { map: tex(c), em: tex(ce) };
}

/* ------------------------------------------------------------------ */
/* Enseignes lumineuses                                                */
/* ------------------------------------------------------------------ */
export interface SignOpts { color?: string; glow?: string; bg?: string; font?: string; w?: number; h?: number; border?: string; weight?: string; sub?: string; subColor?: string }
const signCache = new Map<string, THREE.Texture>();
export function signTexture(text: string, o: SignOpts = {}) {
  const key = text + JSON.stringify(o);
  const hit = signCache.get(key); if (hit) return hit;
  const W = o.w ?? 1024, H = o.h ?? 256;
  const [c, g] = canvas(W, H);
  if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, W, H); }
  if (o.border) { g.strokeStyle = o.border; g.lineWidth = H * 0.05; g.shadowColor = o.border; g.shadowBlur = H * 0.12; g.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12); }
  const font = o.font ?? "Georgia, 'Times New Roman', serif";
  let size = H * (o.sub ? 0.5 : 0.62);
  g.font = `${o.weight ?? "700"} ${size}px ${font}`;
  while (g.measureText(text).width > W * 0.88 && size > 10) { size *= 0.92; g.font = `${o.weight ?? "700"} ${size}px ${font}`; }
  g.textAlign = "center"; g.textBaseline = "middle";
  const y = o.sub ? H * 0.42 : H * 0.53;
  g.shadowColor = o.glow ?? o.color ?? "#fff"; g.shadowBlur = H * 0.14;
  g.fillStyle = o.color ?? "#fff";
  for (let i = 0; i < 3; i++) g.fillText(text, W / 2, y);
  g.shadowBlur = 0; g.fillStyle = "rgba(255,255,255,.85)"; g.globalAlpha = 0.5; g.fillText(text, W / 2, y); g.globalAlpha = 1;
  if (o.sub) { g.font = `600 ${H * 0.17}px ${o.font ?? "Helvetica, Arial, sans-serif"}`; g.fillStyle = o.subColor ?? "#fff"; g.shadowColor = o.subColor ?? "#fff"; g.shadowBlur = H * 0.08; g.fillText(o.sub, W / 2, H * 0.8); }
  const t = tex(c, false);
  signCache.set(key, t);
  return t;
}

/* ------------------------------------------------------------------ */
/* Sols                                                                */
/* ------------------------------------------------------------------ */
function asphalt() {
  const [c, g] = canvas(256, 256); const R = rng(11);
  g.fillStyle = "#2b2d31"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) { const v = 30 + R() * 40; g.fillStyle = `rgba(${v},${v},${v + 4},.5)`; g.fillRect(R() * 256, R() * 256, 1, 1); }
  for (let i = 0; i < 10; i++) { g.fillStyle = "rgba(10,10,12,.18)"; g.beginPath(); g.ellipse(R() * 256, R() * 256, 10 + R() * 40, 6 + R() * 20, R() * 3, 0, 7); g.fill(); }
  return tex(c);
}
function pavement(base: string, line: string, cell = 64) {
  const [c, g] = canvas(256, 256); const R = rng(base.length * 31);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${R() * 0.06})`; g.fillRect(R() * 256, R() * 256, 2, 2); }
  g.strokeStyle = line; g.lineWidth = 2;
  for (let i = 0; i <= 256; i += cell) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  return tex(c);
}
function grass() {
  const [c, g] = canvas(256, 256); const R = rng(5);
  g.fillStyle = "#2f4a26"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) { const k = R(); g.fillStyle = k < 0.5 ? "rgba(62,96,44,.5)" : k < 0.8 ? "rgba(36,58,28,.5)" : "rgba(90,110,50,.35)"; g.fillRect(R() * 256, R() * 256, 1 + R() * 2, 1 + R() * 3); }
  return tex(c);
}
function terrain() {
  const [c, g] = canvas(512, 512); const R = rng(9);
  g.fillStyle = "#2a3a22"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "60,80,40" : "25,35,20"},.18)`; g.beginPath(); g.arc(R() * 512, R() * 512, 10 + R() * 60, 0, 7); g.fill(); }
  for (let i = 0; i < 12000; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "70,95,50" : "20,30,15"},.4)`; g.fillRect(R() * 512, R() * 512, 1, 2); }
  return tex(c);
}

/* Écran LED du sportsbook (redessiné périodiquement) */
export function makeScreen() {
  const [c, g] = canvas(1024, 384);
  const t = tex(c, false);
  let tick = 0;
  const draw = () => {
    tick++;
    // terrain
    const pg = g.createLinearGradient(0, 0, 0, 384); pg.addColorStop(0, "#1d7a3a"); pg.addColorStop(1, "#0f4a22");
    g.fillStyle = pg; g.fillRect(0, 0, 640, 384);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,.04)" : "rgba(0,0,0,.05)"; g.fillRect(i * 80, 0, 80, 384); }
    g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 3; g.strokeRect(20, 20, 600, 344); g.beginPath(); g.moveTo(320, 20); g.lineTo(320, 364); g.stroke();
    g.beginPath(); g.arc(320, 192, 50, 0, 7); g.stroke(); g.strokeRect(20, 112, 70, 160); g.strokeRect(550, 112, 70, 160);
    const R = rng(tick);
    for (let i = 0; i < 22; i++) { g.fillStyle = i < 11 ? "#e8ecff" : "#ff3b47"; g.beginPath(); g.arc(40 + R() * 560, 40 + R() * 300, 6, 0, 7); g.fill(); }
    g.fillStyle = "#fff"; g.beginPath(); g.arc(120 + ((tick * 37) % 400), 100 + ((tick * 53) % 180), 5, 0, 7); g.fill();
    // cotes
    g.fillStyle = "#0a1022"; g.fillRect(640, 0, 384, 384);
    g.fillStyle = "#fff"; g.font = "800 46px Helvetica, Arial"; g.fillText("LIVE ODDS", 670, 64);
    g.fillStyle = "#d4af37"; g.fillRect(670, 82, 320, 4);
    const odds = [["1", 1.5 + R() * 1.2], ["X", 2.8 + R() * 1.4], ["2", 3.2 + R() * 2]] as const;
    odds.forEach(([k, v], i) => { g.fillStyle = "#9fb3ff"; g.font = "700 44px Helvetica, Arial"; g.fillText(k, 680, 150 + i * 80); g.fillStyle = "#fff"; g.fillText(v.toFixed(2), 860, 150 + i * 80); });
    g.fillStyle = "#ff3b47"; g.beginPath(); g.arc(990, 40, 9, 0, 7); g.fill();
    t.needsUpdate = true;
  };
  draw();
  return { texture: t, draw };
}

/* Bandeau défilant (LED) */
export function makeTicker(text: string, color = "#ffd166") {
  const [c, g] = canvas(2048, 64);
  g.fillStyle = "#05070d"; g.fillRect(0, 0, 2048, 64);
  g.font = "700 40px Helvetica, Arial"; g.fillStyle = color; g.textBaseline = "middle"; g.shadowColor = color; g.shadowBlur = 8;
  let x = 10; while (x < 2048) { g.fillText(text, x, 34); x += g.measureText(text).width + 60; }
  const t = tex(c); t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/* Carte géante holographique (toit du Card Shop) */
function cardTexture() {
  const [c, g] = canvas(256, 356);
  const gr = g.createLinearGradient(0, 0, 256, 356); gr.addColorStop(0, "#c4a1ff"); gr.addColorStop(0.5, "#ffd166"); gr.addColorStop(1, "#4fd1ff");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 356);
  g.fillStyle = "#140c2a"; g.fillRect(14, 14, 228, 328);
  const art = g.createRadialGradient(128, 130, 10, 128, 130, 110); art.addColorStop(0, "#ffe7a3"); art.addColorStop(1, "#5b2bb3");
  g.fillStyle = art; g.fillRect(28, 50, 200, 160);
  g.fillStyle = "#fff"; g.font = "700 24px Georgia"; g.textAlign = "center"; g.fillText("MYTHIQUE", 128, 38);
  g.fillStyle = "#ffd166"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 22 : 52; g.lineTo(128 + Math.cos(a) * r, 130 + Math.sin(a) * r); } g.fill();
  g.fillStyle = "rgba(255,255,255,.7)"; for (let i = 0; i < 4; i++) g.fillRect(36, 236 + i * 22, 184 - i * 30, 8);
  g.fillStyle = "#ffd166"; g.font = "700 22px Georgia"; g.fillText("◈ 9 999", 128, 330);
  return tex(c, false);
}

function stripes(a: string, b: string) {
  const [c, g] = canvas(128, 32);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 16, 0, 16, 32); }
  return tex(c);
}

/* Halo lumineux au sol (lampadaires) */
function glowDisc() {
  const [c, g] = canvas(128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,200,120,.55)"); gr.addColorStop(0.4, "rgba(255,170,90,.18)"); gr.addColorStop(1, "rgba(255,160,80,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return tex(c, false);
}

/* ------------------------------------------------------------------ */
/* Catalogue                                                           */
/* ------------------------------------------------------------------ */
const std = (color: string, rough = 0.7, metal = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
const glow = (color: string, k = 2) => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); m.color.multiplyScalar(k); return m; };

function build() {
  const facades = {} as Record<FacadeStyle, THREE.MeshStandardMaterial[]>;
  (Object.keys(FACADES) as FacadeStyle[]).forEach(s => {
    const f = FACADES[s];
    facades[s] = [0, 1].map(v => { const { map, em } = drawFacade(s, v); return new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 1.15, roughness: f.rough, metalness: f.metal, envMapIntensity: 1.1 }); });
  });
  const asp = asphalt();
  const m = {
    facades,
    // structure
    concrete: std("#8f8b84", 0.85), concreteDark: std("#4d4c49", 0.9), concreteLight: std("#a9a49a", 0.8),
    stone: std("#d9ccb3", 0.75), stoneDark: std("#9c8f78", 0.8), marble: std("#ece6dc", 0.35, 0.05),
    blackMarble: std("#16130f", 0.25, 0.2), burgundy: std("#5a0f1c", 0.55, 0.1), burgundyDark: std("#3a0812", 0.6, 0.1),
    brick: std("#7a3b2a", 0.95), white: std("#dedad2", 0.6), plaster: std("#d8c7a8", 0.9), cream: std("#e9dfc8", 0.8),
    wood: std("#6b4528", 0.7), woodLight: std("#a8774a", 0.7), roofTile: std("#8a3b26", 0.85), roofSlate: std("#3b3f46", 0.7, 0.1),
    roofDark: std("#2a2c30", 0.9), roofGravel: std("#55565a", 1), metal: std("#8c939b", 0.35, 0.8), darkMetal: std("#2a2e34", 0.4, 0.7),
    steel: std("#b8bec6", 0.25, 0.9), gold: std("#d4af37", 0.25, 1), goldDark: std("#8a6a1e", 0.35, 1), copper: std("#5f8f7f", 0.6, 0.4),
    red: std("#a3161f", 0.5, 0.1), fireRed: std("#b3141c", 0.45, 0.2), blue: std("#1d4ed8", 0.5), navy: std("#162447", 0.6),
    yellow: std("#e0b100", 0.5), orange: std("#d9661c", 0.6), green: std("#2f6b3a", 0.8), purple: std("#4b2a86", 0.5, 0.2),
    rubber: std("#151515", 0.9), canvasWhite: std("#f3efe6", 0.95, 0, { side: THREE.DoubleSide }),
    // verre
    glass: std("#28394a", 0.08, 0.9, { envMapIntensity: 1.4 }), glassLight: std("#7fa7c2", 0.06, 0.85, { transparent: true, opacity: 0.55, envMapIntensity: 1.5 }),
    glassGold: std("#8c6a2c", 0.1, 0.95, { envMapIntensity: 1.3 }), glassTeal: std("#2c6b66", 0.08, 0.9, { envMapIntensity: 1.4 }),
    shopWindow: std("#2a2a2a", 0.15, 0.3, { emissive: new THREE.Color("#ffcf8a"), emissiveIntensity: 1.1 }),
    lobby: std("#3a2a18", 0.2, 0.3, { emissive: new THREE.Color("#ffbf70"), emissiveIntensity: 1.25 }),
    lobbyCool: std("#1e2a36", 0.2, 0.3, { emissive: new THREE.Color("#cfe4ff"), emissiveIntensity: 1 }),
    // sols
    asphalt: new THREE.MeshStandardMaterial({ map: asp, roughness: 0.92, color: "#7a7a7a" }),
    road: new THREE.MeshStandardMaterial({ map: asp, roughness: 0.9, color: "#8d8d8d", polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    sidewalk: new THREE.MeshStandardMaterial({ map: pavement("#6f6a63", "rgba(30,26,22,.4)", 32), roughness: 0.9 }),
    paving: new THREE.MeshStandardMaterial({ map: pavement("#b5a88f", "rgba(70,60,45,.35)", 64), roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    plazaMarble: new THREE.MeshStandardMaterial({ map: pavement("#cfc6b6", "rgba(90,80,60,.3)", 128), roughness: 0.35, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    grass: new THREE.MeshStandardMaterial({ map: grass(), roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    terrain: new THREE.MeshStandardMaterial({ map: terrain(), roughness: 1 }),
    water: std("#1b4f6b", 0.05, 0.3, { envMapIntensity: 2, emissive: new THREE.Color("#0b3550"), emissiveIntensity: 0.4 }),
    pool: std("#2bb6d6", 0.05, 0.1, { emissive: new THREE.Color("#0fa3c9"), emissiveIntensity: 0.9 }),
    pitch: std("#2f7d3a", 0.95),
    track: std("#9a3b2a", 0.95),
    sand: std("#cdb78b", 1),
    rail: std("#6f6a64", 0.5, 0.6),
    ballast: std("#4d4843", 1),
    markWhite: new THREE.MeshBasicMaterial({ color: "#d9d6cc", polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    markYellow: new THREE.MeshBasicMaterial({ color: "#d9a520", polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    // lumières
    warmLight: glow("#ffd59a", 2.2), coolLight: glow("#dff0ff", 2), neonGold: glow("#ffc94a", 2.6), neonRed: glow("#ff2a3d", 2.6),
    neonBlue: glow("#2fa8ff", 2.4), neonPurple: glow("#b77dff", 2.6), neonGreen: glow("#38f28a", 2.2), neonPink: glow("#ff4fb3", 2.4),
    redLight: glow("#ff2020", 3), greenLight: glow("#20ff6a", 2.5), amberLight: glow("#ffb020", 2.5), whiteLight: glow("#ffffff", 2.5),
    bulbs: glow("#fff2c4", 3), bulbsOff: glow("#7a5a2a", 0.8), aviation: glow("#ff2020", 3),
    windowWarm: std("#2a2016", 0.3, 0, { emissive: new THREE.Color("#ffc47a"), emissiveIntensity: 1.3 }),
    lampGlow: new THREE.MeshBasicMaterial({ map: glowDisc(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }),
    // textures spéciales
    card: new THREE.MeshStandardMaterial({ map: cardTexture(), roughness: 0.2, metalness: 0.5, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.55, emissiveMap: null as THREE.Texture | null }),
    awningRed: new THREE.MeshStandardMaterial({ map: stripes("#a3161f", "#f2ebe0"), roughness: 0.9, side: THREE.DoubleSide }),
    awningGreen: new THREE.MeshStandardMaterial({ map: stripes("#1f5f3a", "#f2ebe0"), roughness: 0.9, side: THREE.DoubleSide }),
    awningPurple: new THREE.MeshStandardMaterial({ map: stripes("#4b2a86", "#e9ddff"), roughness: 0.9, side: THREE.DoubleSide }),
    awningBlue: new THREE.MeshStandardMaterial({ map: stripes("#1d3d7a", "#eef2ff"), roughness: 0.9, side: THREE.DoubleSide }),
    invisible: new THREE.MeshBasicMaterial({ visible: false }),
  };
  m.card.emissiveMap = m.card.map;
  return m;
}

export type Mats = ReturnType<typeof build>;
let M: Mats | null = null;
export function mats(): Mats {
  if (!M) M = build();
  return M;
}

/* Matériaux d'enseigne (MeshBasic, non affectés par le tone mapping pour un vrai effet néon) */
const signMatCache = new Map<string, THREE.MeshBasicMaterial>();
export function signMaterial(text: string, o: SignOpts = {}, intensity = 1.6) {
  const key = text + JSON.stringify(o) + intensity;
  let m = signMatCache.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ map: signTexture(text, o), transparent: !o.bg, toneMapped: false, side: THREE.DoubleSide, depthWrite: !!o.bg });
    m.color.setScalar(intensity);
    signMatCache.set(key, m);
  }
  return m;
}

/* ------------------------------------------------------------------ */
/* Géométries partagées                                                */
/* ------------------------------------------------------------------ */
const geoCache = new Map<string, THREE.BufferGeometry>();
export function cachedGeo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key) as T | undefined;
  if (!g) { g = make(); geoCache.set(key, g); }
  return g;
}
export const unitBox = () => cachedGeo("box", () => new THREE.BoxGeometry(1, 1, 1));
export const unitCyl = (seg = 16) => cachedGeo("cyl" + seg, () => new THREE.CylinderGeometry(0.5, 0.5, 1, seg));
export const unitPlane = () => cachedGeo("plane", () => new THREE.PlaneGeometry(1, 1));
export const unitSphere = (seg = 16) => cachedGeo("sph" + seg, () => new THREE.SphereGeometry(0.5, seg, Math.max(8, seg / 2)));

/** Boîte dont les UV sont en coordonnées monde : la texture de façade garde la bonne échelle quelle que soit la taille */
export function facadeBox(w: number, h: number, d: number, style: FacadeStyle, offU = 0, offV = 0) {
  const f = FACADES[style];
  const tw = f.bayW * 8, th = f.floorH * 8;
  const key = `fb|${w.toFixed(2)}|${h.toFixed(2)}|${d.toFixed(2)}|${style}|${offU}|${offV}`;
  return cachedGeo(key, () => {
    const g = new THREE.BoxGeometry(w, h, d);
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const nx = nor.getX(i), ny = nor.getY(i);
      if (Math.abs(ny) > 0.5) { uv.setXY(i, 0.003, 0.003); continue; }
      const s = Math.abs(nx) > 0.5 ? (nx > 0 ? -z : z) + d / 2 : (nor.getZ(i) > 0 ? x : -x) + w / 2;
      uv.setXY(i, s / tw + offU / 8, (y + h / 2) / th + offV / 8);
    }
    uv.needsUpdate = true;
    return g;
  });
}
