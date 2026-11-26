// Préparation du système immobilier.
// Aujourd'hui : lecture facultative de la table `city_properties` (migration 015).
// Si la table n'existe pas encore, la ville fonctionne normalement avec les valeurs par défaut du registre.
// Plus tard : l'achat passera par une fonction RPC sécurisée `buy_property(building_id)`
// (comme les autres opérations d'argent de l'application), jamais par un insert direct.
import { BUILDINGS } from "./buildings";
import type { CityBuilding, PropertyRow } from "./types";

export const isBuyable = (b: CityBuilding) => b.kind === "buyable";

/** Fusionne l'état venant de Supabase avec le registre local. */
export function mergeProperties(rows: PropertyRow[] | null | undefined): CityBuilding[] {
  if (!rows?.length) return BUILDINGS;
  const byId = new Map(rows.map(r => [r.building_id, r]));
  return BUILDINGS.map(b => {
    const r = byId.get(b.id);
    if (!r || !isBuyable(b)) return b;
    return { ...b, status: r.status, ownerId: r.owner_id, ownerName: r.owner?.username ?? null, price: r.price ?? b.price };
  });
}

/** Lecture côté client. Ne lève jamais d'erreur : la ville ne doit pas dépendre de cette table. */
export async function fetchProperties(sb: { from: (t: string) => any }): Promise<PropertyRow[]> {
  try {
    const { data, error } = await sb.from("city_properties").select("building_id,owner_id,status,price,owner:profiles(username)");
    if (error) return [];
    return (data ?? []) as PropertyRow[];
  } catch {
    return [];
  }
}

export const formatPrice = (n?: number) => (n == null ? "—" : `${Number(n).toLocaleString("fr-FR")} ◈`);
