> **ARCHIVED — do not use for implementation.** Historical French brief from the start of
> the project. Several decisions were superseded since: the UI/copy is now English, dates
> are DD/MM/YYYY, `duration`/`legacy_duration` was removed, and the schema in
> `supabase/migrations/` is authoritative. For current work read `CLAUDE.md`,
> `docs/architecture.md` and `docs/bgg-integration.md` instead. Open this file only when
> the user explicitly asks about the original brief.

# Brief de projet — « MeepleTable » (v2, repart de zéro)

**Nom de l'application : MeepleTable** (écrit en un mot, deux majuscules). Slug / nom du package / projet Vercel :
`meepletable`. Utiliser ce nom dans le titre des pages (`<title>`), le header, le README, la page « À propos »,
les métadonnées Open Graph et le `package.json`. Ne pas mentionner « BGG » ni « BoardGameGeek » dans le nom
(marque de BGG) ; BGG n'apparaît que comme source créditée, avec le logo « Powered by BGG ».

> Ce fichier est le brief complet du projet. À placer à la racine du dépôt sous le nom `AGENTS.md`
> (OpenCode le lit automatiquement), ou à coller comme premier prompt.
> **Consigne d'exécution :** travaille phase par phase (section 9). À la fin de chaque phase,
> vérifie que `npm run build` passe, résume ce qui est fait, puis enchaîne sur la suivante
> sans me redemander de confirmation, sauf blocage réel.

---

## 1. Objectif

Application web pour joueurs de jeux de société, utilisable à deux ou plus :

1. Gérer sa **collection** de jeux (données enrichies via BoardGameGeek).
2. Créer des **tournois** entre soi et d'autres joueurs (simples noms, sans compte), lancer des
   **matchs** avec un jeu de sa collection et noter le vainqueur.
3. Consulter un **dashboard de statistiques** par tournoi.
4. Voir les **jeux tendances** : ceux de l'application (activité des utilisateurs) et ceux de BGG.

Utilisateur principal : un couple de joueurs (soi + partenaire), mais l'app doit être multi-utilisateurs
et propre dès le départ (auth, isolation des données).

## 2. Stack imposée

- **Next.js (App Router) + TypeScript strict**, déployé sur **Vercel**.
- **Supabase** : Auth, Postgres, Row Level Security. Client via `@supabase/ssr`.
- **Tailwind CSS** + **shadcn/ui**.
- Validation : **zod**. Formulaires : **react-hook-form**.
- Parsing XML BGG : **fast-xml-parser**.
- Graphiques du dashboard : **recharts**.
- Migrations SQL versionnées dans `supabase/migrations/` (Supabase CLI), seed optionnel dans `supabase/seed.sql`.
- Pas d'ORM : requêtes via supabase-js, types générés (`supabase gen types typescript`).
- Variables d'environnement documentées dans `.env.example` :
  `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (serveur uniquement),
  `BGG_API_TOKEN` (serveur uniquement).

## 3. Intégration BoardGameGeek — point critique

Source : XML API2 de BGG (`https://boardgamegeek.com/xmlapi2/...`, documentée aussi via
https://publicapi.dev/board-game-geek-api, qui n'est qu'un annuaire).

**⚠ Depuis fin 2025, l'API BGG exige une inscription et un token Bearer** :

- Enregistrer l'application sur https://boardgamegeek.com/applications (usage **non commercial**).
  L'approbation peut prendre une semaine ou plus.
- Chaque requête envoie `Authorization: Bearer <BGG_API_TOKEN>`.
- Appeler `https://boardgamegeek.com` **sans** `www`.
- Le token ne doit **jamais** arriver au navigateur : tous les appels BGG passent par des
  **Route Handlers / Server Actions** Next.js.
- Conditions d'utilisation à respecter : données **non modifiées**, mention **« Powered by BGG »**
  avec logo lié à BoardGameGeek dans l'interface publique, usage non commercial, et **interdiction
  d'utiliser les données pour entraîner une IA**.
- Respecter les limites de débit : requêtes séquentielles, pas de rafales, retry avec backoff
  sur 429/202 (BGG renvoie parfois 202 « en cours de préparation » — réessayer après quelques secondes).

**Pendant que le token est en attente de validation**, l'app doit rester utilisable :

- Si `BGG_API_TOKEN` est absent ou invalide, la recherche BGG affiche un message clair et propose
  l'**ajout manuel** d'un jeu (nom, image par URL optionnelle, durée).
- Le code BGG est isolé dans `src/lib/bgg/` derrière une interface (`searchGames`, `getGame`, `getHot`)
  pour pouvoir mocker facilement.

Endpoints utilisés :

- Recherche : `/xmlapi2/search?query=<q>&type=boardgame`
- Détail : `/xmlapi2/thing?id=<id>&stats=1` → nom principal, année, description (décoder les entités HTML),
  `image`, `thumbnail`, note moyenne (`statistics.ratings.average`), joueurs min/max, durée de jeu.
- Tendances BGG : `/xmlapi2/hot?type=boardgame`

**Cache** : les fiches de jeux sont stockées dans la table `games` (cache partagé entre utilisateurs,
rafraîchi si `cached_at` > 30 jours). La liste « hot » est mise en cache 1 h (`fetch` avec
`next: { revalidate: 3600 }` ou table `bgg_hot_cache`). Ne jamais appeler BGG à chaque rendu de page.

## 4. Modèle de données (Postgres / Supabase)

Écrire les migrations complètes avec **RLS activée sur toutes les tables**.

```
profiles            id uuid PK → auth.users, display_name text, created_at
games               bgg_id int PK, name, year, description, image_url, thumbnail_url,
                    rating numeric, min_players, max_players, playing_time, cached_at
                    -- cache partagé : lecture pour tout utilisateur authentifié,
                    -- écriture uniquement côté serveur (service role)
collection_items    id uuid PK, user_id → profiles, bgg_id int NULL → games,
                    custom_name text NULL (jeu ajouté à la main), custom_image_url NULL,
                    duration enum('fast','mid','big') NULL, notes text NULL, created_at
                    -- UNIQUE(user_id, bgg_id) ; CHECK (bgg_id IS NOT NULL OR custom_name IS NOT NULL)
game_options        id uuid PK, collection_item_id → collection_items ON DELETE CASCADE,
                    label text, kind enum('boolean','choice'), choices text[] NULL
                    -- réglages/extensions optionnels d'un jeu (ex. Everdell : extension Pearlbrook oui/non ;
                    --   Harmonies : plateau « eau » / « terre »)
tournaments         id uuid PK, owner_id → profiles, name text, target_games int NOT NULL CHECK (>0),
                    status enum('active','finished') DEFAULT 'active', created_at, finished_at NULL
tournament_players  id uuid PK, tournament_id → tournaments ON DELETE CASCADE,
                    display_name text, user_id uuid NULL → profiles, is_owner bool DEFAULT false,
                    position int
                    -- l'utilisateur connecté est ajouté automatiquement (is_owner = true) ;
                    -- les autres joueurs sont de simples noms, sans compte
matches             id uuid PK, tournament_id → tournaments ON DELETE CASCADE,
                    collection_item_id uuid NULL → collection_items ON DELETE SET NULL,
                    game_name text NOT NULL,        -- snapshot, reste lisible si le jeu est retiré
                    game_bgg_id int NULL,           -- snapshot, sert aux tendances
                    played_at date DEFAULT current_date,
                    winner_player_id uuid NULL → tournament_players,   -- NULL = égalité
                    settings jsonb DEFAULT '{}',    -- ex. {"Plateau":"Terre","Pearlbrook":"Oui"}
                    created_at
```

**RLS** : un utilisateur ne lit/écrit que ses propres `collection_items`, `game_options`, `tournaments`
(`owner_id = auth.uid()`), et les `tournament_players` / `matches` de ses tournois (via sous-requête sur
`tournaments`). `profiles` : lecture/écriture de sa propre ligne. Trigger `on auth.users insert` →
création du profil.

**Agrégats inter-utilisateurs (tendances de l'app)** : ne jamais ouvrir les tables en lecture globale.
Créer des **fonctions SQL `SECURITY DEFINER`** (ou vues) qui n'exposent que des compteurs anonymes :

- `trending_app_games(days int default 30, lim int default 10)` → `bgg_id, name, image_url, matches_count,
collectors_count` (nombre de matchs joués sur la période + nombre de collections qui contiennent le jeu).
- Aucune donnée personnelle (ni noms de joueurs, ni user_id) ne doit sortir de ces fonctions.

**Statistiques de tournoi** : fonctions/vues SQL (ou requêtes serveur) qui renvoient, pour un tournoi :

- victoires par joueur (+ égalités) et pourcentage,
- victoires par joueur **et par jeu** (matrice jeu × joueur),
- nombre de parties par jeu,
- série de victoires en cours / meilleure série,
- progression `matchs joués / target_games`.

## 5. Fonctionnalités détaillées

### 5.1 Authentification

- Supabase Auth : **email + lien magique** (et Google OAuth si simple à brancher).
- Middleware Next.js protégeant toutes les routes sauf `/login`, `/about` et la page d'accueil publique.
- Toute donnée utilisateur (collection, tournois) est rattachée à `auth.uid()`.

### 5.2 Collection

- Recherche d'un jeu par nom (BGG) avec debounce, résultats avec miniature + année.
- Ajout à la collection en un clic → récupération de la fiche complète (nom, image, note, description,
  joueurs, durée) et mise en cache dans `games`.
- Ajout manuel possible (mode dégradé sans BGG).
- Fiche d'un jeu de la collection : image, note BGG, description (repliable), durée Fast/Mid/Big
  éditable, **réglages optionnels** (CRUD sur `game_options`).
- Liste en grille avec filtre par durée, tri par nom/note, suppression avec confirmation.

### 5.3 Tournois

- Création : nom du tournoi, **nombre de parties** (`target_games`), joueurs :
  l'utilisateur connecté est joueur n°1 (nom modifiable), puis **ajout d'autres joueurs en saisissant
  simplement un nom** (2 à 8 joueurs au total).
- Page du tournoi : progression (« 4 / 10 parties »), classement en direct, historique des matchs.
- **Lancer un match** : choisir un jeu **de sa collection** (liste filtrable par durée),
  ou **tirage au sort** parmi sa collection (avec filtre Fast/Mid/Big) ; si le jeu a des réglages,
  chacun est tiré au hasard (boolean 50/50, choice équiprobable) et pré-rempli mais modifiable.
- **Enregistrer le résultat en un minimum d'actions** : après le match, un écran affiche un gros bouton
  par joueur (« Qui a gagné ? ») + un bouton « Égalité ». Un seul clic valide.
- Le match peut être créé « en cours » puis clôturé, ou saisi directement avec son résultat
  (rattrapage de parties passées avec date modifiable).
- Modifier / supprimer un match (correction d'erreur).
- Quand `matches = target_games`, proposer de **clôturer** le tournoi (affichage du vainqueur final)
  ou de **prolonger** (augmenter `target_games`). Un tournoi clôturé reste consultable en lecture seule.

### 5.4 Dashboard de statistiques (par tournoi)

- Cartes de score par joueur (victoires, % de victoires).
- Graphique en barres : victoires par jeu, empilées par joueur.
- Filtre « sur un jeu » : détail des victoires par joueur pour un jeu choisi.
- Série en cours, meilleure série, jeu le plus joué, jeu où chaque joueur domine.
- Journal des matchs (date, jeu, réglages, vainqueur).
- Page « Tous mes tournois » avec résumé de chacun.

### 5.5 Jeux tendances

- **Tendances de l'app** : top des jeux les plus joués / ajoutés sur les 30 derniers jours, via la fonction
  SQL agrégée (anonyme). Bouton « Ajouter à ma collection ».
- **Tendances BGG** : liste « hot » BGG (cache 1 h) avec image, rang, année. Bouton « Ajouter à ma collection ».
- Les deux listes sont affichées sur la page d'accueil connectée, en deux onglets ou deux sections.
- Afficher « Powered by BGG » à proximité des données BGG.

## 6. Pages / routes

```
/                       accueil : tendances (app + BGG), accès rapide au tournoi actif
/login                  connexion (lien magique / Google)
/about                  page « À propos » publique (accessible sans connexion) : présentation de MeepleTable
                        en 2-3 phrases, crédit à BoardGameGeek avec le logo « Powered by BGG » lié à
                        https://boardgamegeek.com, contact par email, mention « usage non commercial »
/collection             grille de la collection, recherche BGG, ajout manuel
/collection/[id]        fiche d'un jeu + réglages
/tournaments            liste des tournois
/tournaments/new        création
/tournaments/[id]       page du tournoi : classement, lancer un match, historique
/tournaments/[id]/stats dashboard de statistiques
/api/bgg/search         proxy serveur BGG (recherche)
/api/bgg/game/[id]      proxy serveur BGG (fiche + mise en cache)
/api/bgg/hot            proxy serveur BGG (tendances)
```

Privilégier Server Components + Server Actions ; Route Handlers uniquement pour les proxys BGG.

## 7. Direction artistique

Reprise de l'univers de la v1 (fiches bristol sur feutre, esprit « Wes Anderson ») :

- Palette : fond feutre `#223227`, fiches `#F2E9D3`, bord de fiche `#E1D3AC`, encre `#2B2013`,
  laiton `#C08A2E`, rouille `#C1592C` (joueur 1), turquoise `#2F7A73` (joueur 2).
  Prévoir des couleurs additionnelles harmonieuses pour les joueurs 3 à 8.
- Typographies (Google Fonts via `next/font`) : **Fraunces** (titres), **Newsreader** (texte),
  **Space Mono** (étiquettes, chiffres).
- Composants signatures : fiche bristol légèrement inclinée avec trombone laiton, cadre à double filet
  avec amorces d'angle, boutons contour laiton en capitales Space Mono, pastilles de filtre arrondies.
- Responsive **mobile-first** : l'app est utilisée à table, sur téléphone, d'une main.
- Respecter `prefers-reduced-motion`. Contrastes AA minimum.
- Définir ces valeurs comme tokens Tailwind (`tailwind.config.ts` / variables CSS), pas en dur dans les composants.

Facultatif en dernière phase : animation de tirage au sort façon « défilement de fiches » et musique
d'ambiance optionnelle (désactivée par défaut).

## 8. Qualité & sécurité

- TypeScript strict, ESLint, Prettier. Aucun `any` non justifié.
- Validation zod de toutes les entrées serveur et de toutes les réponses BGG (le XML est instable).
- Aucune clé secrète côté client. `SUPABASE_SERVICE_ROLE_KEY` et `BGG_API_TOKEN` uniquement en serveur.
- Tester la RLS : un script ou des tests montrant qu'un utilisateur B ne voit pas les données de A.
- États de chargement (skeletons), états vides et messages d'erreur en **français** partout.
- Interface en **français**. Dates au format `JJ/MM/AAAA`.
- Tests : unitaires sur le parsing BGG (fixtures XML), le calcul des stats et le tirage au sort ;
  un test e2e (Playwright) du parcours « créer tournoi → lancer match → noter vainqueur ».
- `README.md` : installation locale, création du projet Supabase, application des migrations,
  variables d'environnement, déploiement Vercel (étape par étape, destiné à un non-expert du front).

## 9. Plan d'exécution par phases

**Phase 0 — Socle.** Init Next.js + TS + Tailwind + shadcn, tokens de design, layout, `.env.example`,
config Supabase CLI, README de démarrage.
_Critère : `npm run dev` et `npm run build` passent._

**Phase 1 — Base de données & auth.** Migrations complètes (section 4) avec RLS, trigger profil,
génération des types, login lien magique, middleware.
_Critère : connexion fonctionnelle, tests RLS verts._

**Phase 2 — Intégration BGG.** Module `src/lib/bgg/` (search, thing, hot), parsing zod, cache dans `games`,
backoff 202/429, mode dégradé sans token, fixtures XML de test.
_Critère : tests de parsing verts ; sans token, message clair + ajout manuel._

**Phase 3 — Collection.** Recherche, ajout, fiche, durée, réglages (`game_options`), filtres/tri.
_Critère : parcours complet recherche → ajout → fiche → réglage._

**Phase 4 — Tournois & matchs.** Création, joueurs nommés, page tournoi, lancement de match
(sélection + tirage au sort avec filtre durée et réglages aléatoires), saisie du vainqueur en un clic,
égalité, correction/suppression, clôture/prolongation.
_Critère : test e2e du parcours principal vert._

**Phase 5 — Dashboard de stats.** Fonctions SQL ou requêtes, cartes, graphiques recharts, filtre par jeu,
séries, journal.
_Critère : chiffres vérifiés sur un jeu de données de test._

**Phase 6 — Tendances.** Fonction SQL `trending_app_games`, liste hot BGG cachée, accueil, « Powered by BGG ».
_Critère : aucune donnée personnelle exposée ; cache BGG effectif (pas d'appel à chaque rendu)._

**Phase 7 — Finitions & déploiement.** Polish mobile, états vides, accessibilité, animation de tirage
(optionnelle), déploiement Vercel + variables d'environnement, README final.
_Critère : application déployée et utilisable sur téléphone._

## 10. Hors périmètre (pour l'instant)

Paiements, classements publics entre utilisateurs, chat, notifications, import de collection BGG par
nom d'utilisateur (à envisager plus tard : nécessite l'endpoint `/collection` et sa file d'attente 202),
application mobile native.

## 11. Données de départ (optionnel, `supabase/seed.sql` ou script d'import)

Collection de la v1, à pré-charger comme exemple (nom → durée) :
Everdell (big), Inis (big), Living Forest (big), Les Aventuriers du Rail Europe – Big Cities (big),
Duel : Seigneur des Anneaux (mid), Harmonies (mid), Parks (mid), Lueur (mid),
Sea Salt and Pepper (fast), Duel pour Cardia (fast).

Réglages connus :

- Everdell : extension principale (Jeu de base / Spirecrest / Pearlbrook), Bellfaire, Cartes légendaires,
  Pouvoir héroïque, Cartes carnaval (booléens).
- Harmonies : plateau (eau / terre).
- Parks : Nightfall, Wildlife (booléens).
- Duel pour Cardia : paquet (1 / 2), Protection de la nature (booléen).
- Lueur : plateau (Terre / Mer).

Joueurs de l'ancienne version : Tedwyn et Emmalyn.
