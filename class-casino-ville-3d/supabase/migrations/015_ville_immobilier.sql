-- 015 — Ville 3D : préparation du système immobilier (FACULTATIF pour l'instant)
-- La ville fonctionne sans cette table. Une fois exécutée, la ville lit l'état de chaque bien
-- (propriétaire, statut, prix) et l'affiche dans la fiche bâtiment et en « Vue immobilier ».
-- Aucune table existante n'est modifiée.

create table if not exists city_properties (
  building_id text primary key,                 -- identifiant stable défini dans src/lib/city/buildings.ts
  owner_id uuid references profiles on delete set null,
  status text not null default 'disponible' check (status in ('disponible', 'achete', 'occupe')),
  price bigint check (price is null or price >= 0), -- null = prix par défaut du registre
  purchased_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table city_properties enable row level security;

-- Tout joueur connecté peut voir l'état des biens de la ville.
drop policy if exists "biens lisibles" on city_properties;
create policy "biens lisibles" on city_properties for select to authenticated using (true);

-- Seuls les admins peuvent modifier directement (prix, remise en vente…).
drop policy if exists "biens admin" on city_properties;
create policy "biens admin" on city_properties for all to authenticated using (is_admin()) with check (is_admin());

-- Pas de policy INSERT/UPDATE pour les joueurs : l'achat passera plus tard par une fonction
-- security definer `buy_property(p_building_id text)` qui débitera le portefeuille via apply_transaction,
-- exactement comme les autres opérations d'argent de l'application.
