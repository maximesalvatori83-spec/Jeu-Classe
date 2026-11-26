// Types de la ville 3D de Class Casino.
// Chaque bâtiment possède un identifiant unique et stable : c'est la clé
// qui servira à relier la ville au futur système immobilier (table Supabase `city_properties`).

export type District = "centre" | "finance" | "residentiel" | "commerce" | "public" | "loisirs" | "industrie";

/** main : les 4 établissements jouables · buyable : bien immobilier achetable · public : équipement public · decor : décor */
export type BuildingKind = "main" | "buyable" | "public" | "decor";

/** État immobilier. `public` et `decor` ne seront jamais achetables. */
export type PropertyStatus = "disponible" | "achete" | "occupe" | "public" | "decor";

export type FacadeStyle =
  | "glassBlue" | "glassTeal" | "glassGold" | "glassDark" | "office"
  | "brick" | "stone" | "whiteModern" | "plaster" | "industrial";

export type Archetype =
  | "casino" | "bank" | "sportsbook" | "cardshop"
  | "tower" | "setback" | "roundTower" | "bourse"
  | "villa" | "house" | "smallHouse" | "apartments"
  | "supermarket" | "restaurant" | "cafe" | "fastfood" | "boutique" | "electronics" | "mall" | "hotel"
  | "dealership" | "garage" | "gasStation"
  | "hospital" | "fireStation" | "police" | "school" | "university" | "cityHall" | "library" | "courthouse"
  | "station" | "airport"
  | "stadium" | "gym" | "cinema" | "theater" | "concertHall" | "amusementPark" | "park" | "pool" | "circuit" | "museum" | "church"
  | "factory" | "warehouse" | "logistics" | "powerPlant" | "construction" | "dataCenter" | "parking" | "tvTower" | "windFarm";

export interface CityBuilding {
  /** Identifiant unique et stable (ex. "fin-tour-aurum"). Ne jamais le renommer une fois en base. */
  id: string;
  name: string;
  /** Catégorie lisible (ex. "Siège d'entreprise") */
  category: string;
  archetype: Archetype;
  district: District;
  kind: BuildingKind;
  /** Position au sol (centre de l'emprise) et orientation (la façade principale regarde +z local). */
  x: number;
  z: number;
  rot: number;
  /** Emprise (largeur x profondeur) et hauteur indicative */
  w: number;
  d: number;
  h: number;
  style?: FacadeStyle;
  seed: number;
  /** Page de l'application ouverte au clic (bâtiments jouables ou reliés à une fonctionnalité) */
  href?: string;
  /** Texte court affiché dans la fiche */
  tagline?: string;
  /** Immobilier (préparé pour plus tard) */
  price?: number;
  ownerId?: string | null;
  ownerName?: string | null;
  status: PropertyStatus;
}

/** Ligne de la future table Supabase `city_properties` */
export interface PropertyRow {
  building_id: string;
  owner_id: string | null;
  status: "disponible" | "achete" | "occupe";
  price: number | null;
  owner?: { username: string | null } | null;
}

export const DISTRICT_LABEL: Record<District, string> = {
  centre: "Place centrale",
  finance: "Quartier financier",
  residentiel: "Quartier résidentiel",
  commerce: "Quartier commerçant",
  public: "Services publics",
  loisirs: "Loisirs & divertissement",
  industrie: "Zone industrielle",
};

export const STATUS_LABEL: Record<PropertyStatus, string> = {
  disponible: "Disponible à l'achat",
  achete: "Acheté",
  occupe: "Occupé",
  public: "Bâtiment public",
  decor: "Décor",
};
