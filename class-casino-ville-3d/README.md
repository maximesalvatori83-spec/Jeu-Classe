# Class Casino — socle
## 1. Supabase
1. Crée un projet. SQL Editor → colle `supabase/migrations/001_core.sql` → Run.
2. Authentication → Providers → Email : désactive "Confirm email" (pratique pour une classe).
3. Settings → API : copie Project URL, anon key, service_role key.
4. Te rendre admin (après ton inscription) : `update user_roles set role='ADMIN' where user_id=(select id from auth.users where email='TON_EMAIL');`
5. Change le code de classe : `update app_settings set value='"TONCODE"' where key='invite_code';`
Puis colle aussi `supabase/migrations/002_casino_bank.sql` (roulette, machines à sous, banque).
Puis `003_cards_shop.sql` (cartes, shop, revenus passifs). Ensuite, en admin, crée des cartes sur /admin (sans cartes, les caisses ne peuvent rien tirer).
Puis `004_market_bets_blackjack.sql`. Les paris se gèrent sur /admin/paris.
Puis `005_profile_admin_trades.sql`. Admin : /admin, /admin/paris, /admin/general.
Puis `006_poker_notifs.sql` (poker + notifications). Poker : /poker. Le moteur tourne côté serveur (src/lib/poker.ts + /api/poker) avec la clé service_role.
Puis `007_finitions.sql` (machines à sous multiples + jackpot, bots de blackjack).
Puis `008_storage.sql` (import des images de cartes).
Puis `009_patrimoine_profils.sql` (patrimoine, profils publics, confidentialité, correctifs paris).
Puis `010_reset_saison_complet.sql` (le reset de saison remet tout à zéro).
Puis `011_cartes_boosters_avatars_cotes.sql` (boosters, photos de profil, cotes dynamiques).
Puis `012_paris_marches_combines.sql` (marchés, combinés, stats admin).
Puis `013_panneau_echanges.sql` (panneau d'offres).
Si des paris n'apparaissent pas : `014_reparation_paris.sql` (idempotent).
## 2. GitHub
`git init && git add . && git commit -m "init" && git remote add origin <url> && git push -u origin main`
## 3. Vercel
Import le repo. Variables d'environnement : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (Production + Preview). Deploy.
Puis Supabase → Authentication → URL Configuration : Site URL = ton domaine Vercel.
## Local
`cp .env.example .env.local` puis `npm i && npm run dev`

## Cartes : architecture de gabarits
- `scripts/source/sheet.png` : planche de référence (7 raretés). `python3 scripts/extract_card_templates.py` découpe chaque carte en un cadre WebP à fenêtre transparente (`public/cards/<rareté>.webp`) et génère `src/lib/cardTemplates.ts` (zones nom / PV / illustration, en fraction du cadre).
- `src/components/TCard.tsx` choisit le gabarit d'après `card.rarity` et superpose : illustration (derrière le cadre) + nom, revenu/h, description, valeur, numéro (textes réels). Tailles en `cqw` : la carte se réduit d'un seul bloc.
- Pour changer un design : remplacer la planche (ou les zones de `CFG`) et relancer le script. Aucun code à modifier.

## Ville 3D (écran d'accueil)
- `/` affiche la ville 3D (Three.js + React Three Fiber + drei), chargée uniquement côté client.
- L'ancien tableau de bord est conservé tel quel sur `/tableau-de-bord` (bouton 📊 dans la ville, ou clic sur l'Hôtel de Ville).
- Casino → `/casino`, Banque → `/banque`, Sportsbook → `/paris`, Card Shop → `/cartes`. Le Stade ouvre `/classement`.
- Registre des bâtiments : `src/lib/city/buildings.ts` (identifiant unique, catégorie, type main/buyable/public/decor, position, prix, propriétaire, statut).
- Immobilier (à venir) : colle `supabase/migrations/015_ville_immobilier.sql` quand tu voudras activer la table `city_properties`. Sans elle, la ville fonctionne normalement.
- Qualité graphique : Auto / Basse / Moyenne / Haute (sélecteur en haut à droite ; « Auto » baisse le niveau si l'appareil rame).
