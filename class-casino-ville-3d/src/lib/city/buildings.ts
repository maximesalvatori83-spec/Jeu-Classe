// Registre de tous les bâtiments de la ville.
// Chaque entrée a un identifiant unique et stable, une position, une catégorie,
// un type (main / buyable / public / decor), un prix indicatif et un statut.
// Ce fichier est la source de vérité côté client ; la table Supabase `city_properties`
// viendra plus tard surcharger le propriétaire, le statut et le prix (voir realEstate.ts).
import { CENTERS, faceTo, hashStr } from "./layout";
import type { Archetype, BuildingKind, CityBuilding, District, FacadeStyle } from "./types";

type Slot = "full" | "N" | "S" | "NW" | "NE" | "SW" | "SE";
const [C0, C1, C2, C3, C4, C5] = CENTERS;

function lot(cx: number, cz: number, s: Slot) {
  const P = Math.PI;
  switch (s) {
    case "full": return { x: cx, z: cz, w: 34, d: 34, rot: 0 };
    case "N": return { x: cx, z: cz - 9, w: 34, d: 16, rot: P };
    case "S": return { x: cx, z: cz + 9, w: 34, d: 16, rot: 0 };
    case "NW": return { x: cx - 9, z: cz - 9, w: 16, d: 16, rot: P };
    case "NE": return { x: cx + 9, z: cz - 9, w: 16, d: 16, rot: P };
    case "SW": return { x: cx - 9, z: cz + 9, w: 16, d: 16, rot: 0 };
    case "SE": return { x: cx + 9, z: cz + 9, w: 16, d: 16, rot: 0 };
  }
}

const BASE_PRICE: Partial<Record<Archetype, number>> = {
  tower: 2_400_000, setback: 2_200_000, roundTower: 2_600_000, hotel: 3_000_000,
  villa: 1_800_000, house: 420_000, smallHouse: 160_000, apartments: 950_000,
  supermarket: 900_000, restaurant: 320_000, cafe: 180_000, fastfood: 260_000, boutique: 300_000, electronics: 380_000, mall: 4_500_000,
  dealership: 1_100_000, garage: 280_000, gasStation: 340_000,
  gym: 520_000, cinema: 1_300_000, theater: 1_400_000, concertHall: 1_600_000,
  factory: 1_700_000, warehouse: 640_000, logistics: 1_900_000, dataCenter: 2_100_000, parking: 700_000,
  construction: 1_200_000,
};

type Def = Omit<CityBuilding, "seed" | "status" | "x" | "z" | "rot" | "w" | "d"> & Partial<Pick<CityBuilding, "x" | "z" | "rot" | "w" | "d">> & { slot?: [number, number, Slot] };

const list: CityBuilding[] = [];
function add(def: Def) {
  const l = def.slot ? lot(def.slot[0], def.slot[1], def.slot[2]) : { x: 0, z: 0, w: 20, d: 20, rot: 0 };
  const b: CityBuilding = {
    ...def,
    x: def.x ?? l.x, z: def.z ?? l.z, rot: def.rot ?? l.rot, w: def.w ?? l.w, d: def.d ?? l.d,
    seed: hashStr(def.id),
    status: def.kind === "buyable" ? "disponible" : def.kind === "decor" ? "decor" : "public",
    ownerId: null,
  };
  if (b.kind === "buyable" && b.price == null) {
    const base = BASE_PRICE[b.archetype] ?? 500_000;
    const size = Math.sqrt((b.w * b.d) / 256) * (0.6 + Math.min(b.h, 120) / 60);
    b.price = Math.round((base * size) / 5000) * 5000;
  }
  delete (b as any).slot;
  list.push(b);
}

const T = (id: string, name: string, category: string, archetype: Archetype, district: District, kind: BuildingKind, slot: [number, number, Slot], h: number, style?: FacadeStyle, extra: Partial<Def> = {}) =>
  add({ id, name, category, archetype, district, kind, slot, h, style, ...extra });

/* ============ Les 4 établissements principaux, autour de la place centrale ============ */
add({ id: "main-banque", name: "Banque de Class Casino", category: "Banque", archetype: "bank", district: "centre", kind: "main", x: -26, z: -26, rot: faceTo(-26, -26, 0, 0), w: 30, d: 24, h: 46, href: "/banque", tagline: "Dépôts, livrets et placements" });
add({ id: "main-casino", name: "Grand Casino", category: "Casino", archetype: "casino", district: "centre", kind: "main", x: 26, z: -26, rot: faceTo(26, -26, 0, 0), w: 30, d: 24, h: 58, href: "/casino", tagline: "Machines à sous, poker, blackjack, roulette" });
add({ id: "main-sportsbook", name: "Sportsbook Arena", category: "Paris sportifs", archetype: "sportsbook", district: "centre", kind: "main", x: 26, z: 26, rot: faceTo(26, 26, 0, 0), w: 30, d: 24, h: 18, href: "/paris", tagline: "Écrans géants, cotes en direct" });
add({ id: "main-cardshop", name: "Card Shop", category: "Boutique de cartes", archetype: "cardshop", district: "centre", kind: "main", x: -26, z: 26, rot: faceTo(-26, 26, 0, 0), w: 24, d: 18, h: 12, href: "/cartes", tagline: "Boosters, marché, échanges, collection" });

/* ============ Quartier financier (nord) ============ */
T("fin-tour-horizon", "Tour Horizon", "Immeuble de bureaux", "tower", "finance", "buyable", [C2, C0, "NW"], 78, "glassBlue");
T("fin-sterling", "Sterling & Co", "Gestion de patrimoine", "setback", "finance", "buyable", [C2, C0, "NE"], 46, "stone");
T("fin-atlas", "Atlas Conseil", "Cabinet de conseil", "roundTower", "finance", "buyable", [C2, C0, "SW"], 60, "glassTeal");
T("fin-meridian", "Meridian Capital", "Société financière", "setback", "finance", "buyable", [C2, C0, "SE"], 52, "office");
T("fin-aurum", "Tour Aurum", "Siège de grande entreprise", "tower", "finance", "buyable", [C3, C0, "N"], 112, "glassGold", { w: 22, d: 14 });
T("fin-vauban", "Vauban Assurances", "Siège d'assurance", "tower", "finance", "buyable", [C3, C0, "SW"], 40, "office");
T("fin-quantum", "Quantum Fintech", "Entreprise financière", "tower", "finance", "buyable", [C3, C0, "SE"], 56, "glassTeal");
T("hotel-lumiere", "Grand Hôtel Lumière", "Hôtel", "hotel", "commerce", "buyable", [C4, C0, "N"], 58, "stone");
T("fin-lexis", "Lexis Avocats", "Cabinet d'avocats", "tower", "finance", "buyable", [C4, C0, "SW"], 24, "brick");
T("fin-credit-lumiere", "Crédit Lumière", "Banque d'affaires", "setback", "finance", "buyable", [C4, C0, "SE"], 36, "office");
T("pub-stade", "Stade Olympique", "Stade de football", "stadium", "loisirs", "public", [C5, C0, "full"], 22, undefined, { href: "/classement", tagline: "Le classement des joueurs" });

T("res-faubourg-1", "Immeuble du Faubourg", "Immeuble résidentiel", "apartments", "residentiel", "buyable", [C0, C1, "NW"], 22, "brick");
T("res-faubourg-2", "Résidence Haussmann", "Immeuble résidentiel", "apartments", "residentiel", "buyable", [C0, C1, "NE"], 26, "stone");
T("res-faubourg-3", "Les Ateliers", "Lofts", "apartments", "residentiel", "buyable", [C0, C1, "SW"], 18, "brick");
T("res-faubourg-4", "Résidence Rivoli", "Appartements", "apartments", "residentiel", "buyable", [C0, C1, "SE"], 30, "plaster");
T("pub-mairie", "Hôtel de Ville", "Mairie", "cityHall", "public", "public", [C1, C1, "full"], 30, undefined, { href: "/tableau-de-bord", tagline: "Ton tableau de bord et ton patrimoine" });
T("fin-bourse", "Bourse de Class City", "Bourse", "bourse", "finance", "public", [C2, C1, "N"], 22, undefined, { w: 34, d: 18, tagline: "Bientôt : les marchés financiers" });
T("fin-delacroix", "Banque Delacroix", "Tour bancaire", "tower", "finance", "buyable", [C2, C1, "SW"], 48, "stone");
T("fin-orion", "Orion Investissements", "Fonds d'investissement", "tower", "finance", "buyable", [C2, C1, "SE"], 66, "glassBlue");
T("fin-equinoxe", "Tour Équinoxe", "Tour de bureaux", "roundTower", "finance", "buyable", [C3, C1, "NW"], 92, "glassBlue");
T("fin-helvetia", "Helvetia Private Bank", "Banque privée", "setback", "finance", "buyable", [C3, C1, "NE"], 34, "stone");
T("fin-marceau", "Marceau Conseil", "Cabinet de conseil", "tower", "finance", "buyable", [C3, C1, "SW"], 30, "office");
T("fin-novatek", "Siège Novatek", "Siège de grande entreprise", "setback", "finance", "buyable", [C3, C1, "SE"], 74, "glassDark");
T("com-galeries", "Les Galeries", "Centre commercial", "mall", "commerce", "buyable", [C4, C1, "full"], 16);
T("loi-palace", "Cinéma Le Palace", "Cinéma", "cinema", "loisirs", "buyable", [C5, C1, "N"], 14);
T("loi-theatre", "Théâtre des Lumières", "Théâtre", "theater", "loisirs", "buyable", [C5, C1, "SW"], 16);
T("loi-onde", "L'Onde", "Salle de concert", "concertHall", "loisirs", "buyable", [C5, C1, "SE"], 14);

/* ============ Ligne centrale ============ */
T("res-belvedere-1", "Résidence Belvédère", "Appartements modernes", "apartments", "residentiel", "buyable", [C0, C2, "NW"], 34, "whiteModern");
T("res-belvedere-2", "Le Prisme", "Appartements modernes", "tower", "residentiel", "buyable", [C0, C2, "NE"], 42, "whiteModern");
T("res-belvedere-3", "Les Jardins Suspendus", "Appartements modernes", "apartments", "residentiel", "buyable", [C0, C2, "SW"], 26, "whiteModern");
T("res-belvedere-4", "Tour Azur", "Résidence haut de gamme", "tower", "residentiel", "buyable", [C0, C2, "SE"], 48, "glassTeal");
T("pub-tribunal", "Palais de Justice", "Tribunal", "courthouse", "public", "public", [C1, C2, "N"], 20);
T("pub-bibliotheque", "Bibliothèque Voltaire", "Bibliothèque", "library", "public", "public", [C1, C2, "S"], 14);
T("hotel-riviera", "Palace Riviera", "Hôtel de luxe", "hotel", "commerce", "buyable", [C4, C2, "N"], 70, "glassGold");
T("com-gourmet", "Le Gourmet", "Restaurant", "restaurant", "commerce", "buyable", [C4, C2, "SW"], 8);
T("com-cafe-place", "Café de la Place", "Café", "cafe", "commerce", "buyable", [C4, C2, "SE"], 7);
T("com-prestige", "Prestige Autos", "Concession automobile", "dealership", "commerce", "buyable", [C5, C2, "NW"], 9);
T("com-garage", "Garage Central", "Garage automobile", "garage", "commerce", "buyable", [C5, C2, "NE"], 7);
T("com-station", "Station-service", "Station-service", "gasStation", "commerce", "buyable", [C5, C2, "SW"], 6);
T("com-volt", "Volt Électronique", "Magasin d'électronique", "electronics", "commerce", "buyable", [C5, C2, "SE"], 10);

T("res-tilleuls-1", "Maison des Tilleuls", "Maison individuelle", "house", "residentiel", "buyable", [C0, C3, "NW"], 8);
T("res-tilleuls-2", "Maison des Roses", "Maison individuelle", "house", "residentiel", "buyable", [C0, C3, "NE"], 8);
T("res-tilleuls-3", "Maison du Verger", "Maison avec jardin", "house", "residentiel", "buyable", [C0, C3, "SW"], 8);
T("res-tilleuls-4", "Maison Bellevue", "Maison avec garage", "house", "residentiel", "buyable", [C0, C3, "SE"], 8);
T("pub-ecole", "École des Tilleuls", "École", "school", "public", "public", [C1, C3, "N"], 12);
T("loi-club", "Club Athlétique", "Salle de sport", "gym", "loisirs", "buyable", [C1, C3, "S"], 11);
T("com-marche-plus", "Marché Plus", "Supermarché", "supermarket", "commerce", "buyable", [C4, C3, "N"], 9);
T("com-speedy", "Speedy Burger", "Fast-food", "fastfood", "commerce", "buyable", [C4, C3, "SW"], 7);
T("com-bella", "Trattoria Bella", "Restaurant", "restaurant", "commerce", "buyable", [C4, C3, "SE"], 8);
T("pub-police", "Commissariat central", "Commissariat", "police", "public", "public", [C5, C3, "N"], 14);
T("pub-pompiers", "Caserne de pompiers", "Caserne de pompiers", "fireStation", "public", "public", [C5, C3, "S"], 12);

/* ============ Sud de la grille ============ */
const popular = ["Maison Lucas", "Maison Petit", "Maison Moreau", "Maison Garnier", "Maison Roux", "Maison Faure"];
popular.forEach((n, i) => add({ id: `res-pop-${i + 1}`, name: n, category: "Petite maison", archetype: "smallHouse", district: "residentiel", kind: "buyable", x: C0 - 11 + (i % 2) * 22, z: C4 - 12 + Math.floor(i / 2) * 12, rot: i % 2 ? -Math.PI / 2 : Math.PI / 2, w: 10, d: 9, h: 6 }));
T("res-peupliers", "Cité des Peupliers", "Grand immeuble de logements", "apartments", "residentiel", "buyable", [C1, C4, "N"], 38, "plaster");
T("res-lilas", "Résidence Les Lilas", "Immeuble résidentiel", "apartments", "residentiel", "buyable", [C1, C4, "SW"], 20, "brick");
T("res-bellevue", "Immeuble Bellevue", "Logements", "apartments", "residentiel", "buyable", [C1, C4, "SE"], 26, "plaster");
T("pub-parc", "Parc Central", "Parc urbain", "park", "loisirs", "public", [C2, C4, "full"], 2);
T("loi-musee", "Musée d'Art Moderne", "Musée", "museum", "loisirs", "public", [C3, C4, "N"], 14);
T("pub-eglise", "Église Saint-Martin", "Église", "church", "public", "decor", [C3, C4, "S"], 30);
T("pub-hopital", "Hôpital Saint-Louis", "Hôpital", "hospital", "public", "public", [C4, C4, "full"], 32);
T("loi-aquatique", "Centre aquatique", "Piscine", "pool", "loisirs", "public", [C5, C4, "full"], 10);

const modest = ["Maison Blanc", "Maison Girard", "Maison Bonnet", "Maison Dupont"];
modest.forEach((n, i) => add({ id: `res-modeste-${i + 1}`, name: n, category: "Maison modeste", archetype: "smallHouse", district: "residentiel", kind: "buyable", ...lot(C0, C5, (["NW", "NE", "SW", "SE"] as Slot[])[i]), h: 5 }));
T("res-parc-royal", "Résidence Le Parc Royal", "Résidence haut de gamme", "apartments", "residentiel", "buyable", [C1, C5, "N"], 30, "whiteModern");
T("res-terrasses", "Les Terrasses", "Résidence haut de gamme", "tower", "residentiel", "buyable", [C1, C5, "S"], 36, "glassTeal");
T("ind-chantier", "Chantier Tour Zénith", "Chantier de construction", "construction", "industrie", "buyable", [C2, C5, "full"], 60);
T("com-datacenter", "Nexus Data Center", "Centre de données", "dataCenter", "industrie", "buyable", [C3, C5, "N"], 12);
T("com-parking", "Parking Saint-Martin", "Parking", "parking", "commerce", "buyable", [C3, C5, "S"], 12);
const mid = ["Maison des Érables", "Maison Lumière", "Maison du Lac", "Maison Horizon"];
mid.forEach((n, i) => add({ id: `res-erables-${i + 1}`, name: n, category: "Maison individuelle", archetype: "house", district: "residentiel", kind: "buyable", ...lot(C4, C5, (["NW", "NE", "SW", "SE"] as Slot[])[i]), h: 8 }));
T("ind-distri", "Centre de distribution Est", "Centre de distribution", "logistics", "industrie", "buyable", [C5, C5, "full"], 12);

/* ============ Gare (coin nord-ouest de la grille) + université ============ */
T("pub-gare", "Gare Centrale", "Gare", "station", "public", "public", [C0, C0, "full"], 18);
T("pub-universite", "Université de Class City", "Université", "university", "public", "public", [C1, C0, "full"], 24);

/* ============ Villas (ouest) ============ */
const villas = ["Villa Azur", "Villa Les Pins", "Villa Belle Rive", "Villa Horizon", "Villa Mirabelle", "Villa Les Oliviers", "Villa Saphir", "Villa Corail", "Villa Émeraude", "Villa Panorama", "Villa Opale", "Villa des Cèdres"];
villas.forEach((n, i) => { const west = i >= 6; const x = west ? -224 : -182; const z = CENTERS[i % 6];
  add({ id: `villa-${i + 1}`, name: n, category: "Villa de luxe", archetype: "villa", district: "residentiel", kind: "buyable", x, z, rot: west ? Math.PI / 2 : -Math.PI / 2, w: 26, d: 24, h: 10 }); });

/* ============ Zone industrielle (sud) ============ */
add({ id: "ind-acier", name: "Aciéries du Sud", category: "Usine", archetype: "factory", district: "industrie", kind: "buyable", x: -125, z: 240, rot: Math.PI, w: 50, d: 36, h: 16 });
add({ id: "ind-centrale", name: "Centrale électrique", category: "Centrale énergétique", archetype: "powerPlant", district: "industrie", kind: "public", x: -50, z: 248, rot: Math.PI, w: 56, d: 44, h: 40 });
add({ id: "ind-entrepot-nord", name: "Entrepôt Nord", category: "Entrepôt", archetype: "warehouse", district: "industrie", kind: "buyable", x: -110, z: 184, rot: 0, w: 44, d: 26, h: 12 });
add({ id: "ind-entrepot-est", name: "Entrepôt Delta", category: "Entrepôt", archetype: "warehouse", district: "industrie", kind: "buyable", x: 10, z: 184, rot: 0, w: 40, d: 26, h: 11 });
add({ id: "ind-froid", name: "Frigo Logistique", category: "Entrepôt frigorifique", archetype: "warehouse", district: "industrie", kind: "buyable", x: 110, z: 184, rot: 0, w: 44, d: 26, h: 10 });
add({ id: "ind-logistique", name: "Port sec Class City", category: "Zone logistique", archetype: "logistics", district: "industrie", kind: "buyable", x: 45, z: 245, rot: Math.PI, w: 60, d: 46, h: 10 });
add({ id: "ind-auto", name: "Usine Automobile Velox", category: "Usine", archetype: "factory", district: "industrie", kind: "buyable", x: 140, z: 242, rot: Math.PI, w: 52, d: 38, h: 14 });

/* ============ Loisirs (nord) ============ */
add({ id: "loi-lumiereland", name: "Lumière Land", category: "Parc d'attractions", archetype: "amusementPark", district: "loisirs", kind: "buyable", x: 60, z: -242, rot: 0, w: 96, d: 64, h: 40, price: 6_500_000 });
add({ id: "loi-circuit", name: "Circuit Grand Prix", category: "Circuit automobile", archetype: "circuit", district: "loisirs", kind: "buyable", x: -95, z: -250, rot: 0, w: 130, d: 70, h: 8, price: 5_200_000 });
add({ id: "dec-panorama", name: "Tour Panorama", category: "Tour de télécommunication", archetype: "tvTower", district: "loisirs", kind: "public", x: 175, z: -235, rot: 0, w: 16, d: 16, h: 130 });
add({ id: "dec-eoliennes", name: "Parc éolien", category: "Énergie renouvelable", archetype: "windFarm", district: "industrie", kind: "decor", x: 0, z: -315, rot: 0, w: 300, d: 30, h: 50 });

/* ============ Aéroport (est) ============ */
add({ id: "pub-aeroport", name: "Aéroport International", category: "Aéroport", archetype: "airport", district: "public", kind: "public", x: 250, z: 0, rot: 0, w: 140, d: 320, h: 30 });

export const BUILDINGS: CityBuilding[] = list;
export const BUILDING_BY_ID: Record<string, CityBuilding> = Object.fromEntries(list.map(b => [b.id, b]));
export const MAIN_BUILDINGS = list.filter(b => b.kind === "main");
