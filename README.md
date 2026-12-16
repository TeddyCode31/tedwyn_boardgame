# MeepleTable

**MeepleTable** réunit la collection de jeux de société d'un foyer, les tournois organisés
entre proches et les statistiques de chaque partie — dans un carnet de fiches bristol posé
sur du feutre.

- Collection enrichie par les données de BoardGameGeek (ou saisie à la main).
- Tournois de 2 à 8 joueurs, sans compte pour les invités.
- Matchs avec tirage au sort du jeu et de ses réglages, vainqueur en un clic.
- Statistiques par tournoi : victoires, séries, jeux préférés.
- Tendances de l'application (anonymes) et tendances BoardGameGeek.

Interface en français, mobile-first, pensée pour être utilisée à table.

---

## 1. Ce qu'il faut installer

| Outil                                                | Version conseillée | À quoi ça sert                                    |
| ---------------------------------------------------- | ------------------ | ------------------------------------------------- |
| [Node.js](https://nodejs.org)                        | 20 ou plus         | Faire tourner l'application                       |
| npm                                                  | fourni avec Node   | Installer les dépendances                         |
| [Git](https://git-scm.com)                           | récente            | Récupérer le code                                 |
| [Supabase CLI](https://supabase.com/docs/guides/cli) | récente            | Créer la base locale et appliquer les migrations  |
| Un compte [Supabase](https://supabase.com)           | gratuit            | Héberger la base de données et l'authentification |
| Un compte [Vercel](https://vercel.com)               | gratuit            | Mettre le site en ligne                           |

> Vous n'êtes pas à l'aise avec le terminal ? Suivez les étapes dans l'ordre, en copiant
> les commandes une par une. Chaque commande est expliquée.

---

## 2. Installation en local

### 2.1 Récupérer le projet

```bash
git clone <url-du-depot> meepletable
cd meepletable
```

### 2.2 Installer les dépendances

```bash
npm install
```

### 2.3 Créer le fichier de configuration

Copiez le modèle fourni :

```bash
# macOS / Linux
cp .env.example .env.local

# Windows (PowerShell)
Copy-Item .env.example .env.local
```

Gardez ce fichier ouvert : il sera rempli à l'étape 3.

### 2.4 Lancer l'application

```bash
npm run dev
```

Ouvrez <http://localhost:3000>. L'application démarre même sans base de données : la
connexion et les données personnelles seront simplement indisponibles tant que Supabase
n'est pas configuré.

---

## 3. Créer le projet Supabase

### 3.1 Créer le projet

1. Connectez-vous sur <https://supabase.com/dashboard>.
2. Cliquez sur **New project**.
3. Choisissez un nom (par exemple `meepletable`), un mot de passe de base de données
   (notez-le), et la région la plus proche (par exemple `eu-west-3` pour Paris).
4. Attendez la fin de la création (environ deux minutes).

### 3.2 Récupérer les clés

Dans le tableau de bord du projet : **Project Settings → API**.

- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **anon public** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **service_role** → `SUPABASE_SERVICE_ROLE_KEY`

⚠️ La clé `service_role` contourne les règles de sécurité de la base. Elle ne doit
**jamais** être publiée ni utilisée dans du code exécuté par le navigateur.

### 3.3 Appliquer les migrations

Les migrations SQL versionnées se trouvent dans `supabase/migrations/`. Deux méthodes :

**Avec la Supabase CLI (recommandé)**

```bash
supabase login
supabase link --project-ref <reference-du-projet>
supabase db push
```

La _reference_ du projet se trouve dans **Project Settings → General → Reference ID**.

**Sans la CLI**

1. Ouvrez **SQL Editor** dans le tableau de bord Supabase.
2. Ouvrez chaque fichier de `supabase/migrations/` dans l'ordre alphabétique.
3. Copiez son contenu dans l'éditeur et exécutez-le.

### 3.4 Activer la connexion par e-mail

Dans **Authentication → Providers → Email** :

- Activez **Email**.
- Laissez le **magic link** (lien magique) activé : c'est le mode de connexion principal.
- Ajoutez l'URL du site dans **Authentication → URL Configuration** :
  - Site URL : `http://localhost:3000` en local, puis l'URL Vercel en production.
  - Redirect URLs : `http://localhost:3000/auth/callback` (et l'équivalent en production).

### 3.5 Activer la connexion Google (facultatif)

La connexion Google demande **trois réglages cohérents entre eux**, répartis sur deux
consoles. Si un seul manque, le bouton « Continuer avec Google » échoue — c'est la panne
la plus courante, et elle ne vient pas du code.

1. **Google Cloud Console** → _APIs & Services_ → _Credentials_ → OAuth 2.0 Client ID
   (type « Web application ») :
   - _Authorised redirect URIs_ doit contenir **exactement** :
     `https://<ref-projet>.supabase.co/auth/v1/callback`
   - C'est l'URL de **Supabase**, pas celle de votre site. Si elle est absente, Google
     refuse avant même d'afficher l'écran de consentement (`redirect_uri_mismatch`).
2. **Supabase** → _Authentication_ → _Providers_ → _Google_ :
   - Activez le fournisseur et collez le **Client ID** et le **Client Secret** obtenus
     à l'étape 1. Un fournisseur désactivé produit une erreur dès le clic, sans quitter
     le site.
3. **Supabase** → _Authentication_ → _URL Configuration_ → _Redirect URLs_ :
   - Ajoutez `https://<votre-domaine>/auth/callback` **et**
     `http://localhost:3000/auth/callback`.
   - Si l'URL de retour n'est pas dans cette liste, Supabase l'ignore sans rien signaler
     et renvoie vers le Site URL : l'utilisateur retombe sur l'accueil, déconnecté, sans
     message d'erreur.

> **Déploiements de preview Vercel.** Chaque preview a un nom d'hôte unique qui ne peut
> pas figurer dans la liste blanche. L'application utilise donc `NEXT_PUBLIC_SITE_URL`
> comme origine de retour en production : renseignez-la dans les variables
> d'environnement Vercel avec l'URL de production. Conséquence assumée : la connexion
> Google ne fonctionne que sur le domaine de production, le lien magique fonctionne
> partout.

En cas d'échec, l'écran de connexion affiche désormais le **détail technique** renvoyé
par Google ou Supabase sous le message d'erreur : c'est lui qui permet de distinguer les
trois cas ci-dessus.

---

## 4. BoardGameGeek (facultatif au début)

Depuis fin 2025, l'API de BoardGameGeek demande un **token** :

1. Créez une application sur <https://boardgamegeek.com/applications> (usage non
   commercial). L'approbation peut prendre plusieurs jours.
2. Copiez le token fourni dans `BGG_API_TOKEN` (fichier `.env.local`).

**Sans token, l'application reste utilisable** : la recherche BoardGameGeek affiche un
message clair et propose d'ajouter les jeux à la main (nom, image par URL, durée).

Le token reste **exclusivement côté serveur** : toutes les requêtes passent par des Route
Handlers Next.js.

---

## 5. Scripts utiles

| Commande               | Effet                                                |
| ---------------------- | ---------------------------------------------------- |
| `npm run dev`          | Serveur de développement sur <http://localhost:3000> |
| `npm run build`        | Compilation de production                            |
| `npm run start`        | Lance la version compilée                            |
| `npm run lint`         | Vérifie le code avec ESLint                          |
| `npm run typecheck`    | Vérifie les types TypeScript                         |
| `npm run format`       | Formate le code avec Prettier                        |
| `npm run format:check` | Vérifie le formatage sans modifier                   |
| `npm test`             | Tests unitaires (parsing BGG, stats, tirage au sort) |
| `npm run test:e2e`     | Test de bout en bout Playwright (voir section 6)     |
| `npm run db:types`     | Régénère les types Supabase (projet lié)             |
| `npm run db:test`      | Lance les tests RLS pgTAP (Supabase local)           |

---

## 6. Tests

### 6.1 Tests unitaires

```bash
npm test
```

Ils couvrent le parsing des réponses XML de BoardGameGeek (avec des fixtures), le calcul
des statistiques de tournoi et le tirage au sort des jeux et des réglages.

### 6.2 Isolation des données (RLS)

Le fichier `supabase/tests/rls.test.sql` vérifie qu'un utilisateur ne voit ni ne modifie
les données d'un autre. Avec une base Supabase locale :

```bash
supabase start
supabase test db
```

Sans Docker, ces tests ne peuvent pas être exécutés : le SQL est relu manuellement et les
règles RLS sont également appliquées en production par Postgres.

### 6.3 Test de bout en bout (Playwright)

Le test `e2e/tournament.spec.ts` rejoue le parcours principal : créer un tournoi, lancer
un match, désigner le vainqueur et vérifier le classement.

Prérequis :

1. Un projet Supabase accessible avec les migrations appliquées.
2. `SUPABASE_SERVICE_ROLE_KEY` dans `.env.local` (le script de préparation crée un
   utilisateur de test `e2e@meepletable.test` et une collection minimale).
3. Le navigateur Playwright :

```bash
npx playwright install chromium
npm run test:e2e
```

Le test démarre automatiquement `npm run dev` s'il n'y a pas déjà un serveur sur le port 3000. Pour viser une autre URL : `E2E_BASE_URL=https://… npm run test:e2e`.

---

## 7. Données de démonstration (facultatif)

`supabase/seed.sql` ajoute la collection de la v1 (Everdell, Harmonies, Parks, etc.) et
leurs réglages connus au **premier utilisateur** de `auth.users`.

1. Créez votre compte dans l'application.
2. Exécutez `supabase/seed.sql` dans le SQL Editor, ou lancez `supabase db reset` en local.

Le script est idempotent : relancé, il ne crée pas de doublons.

---

## 8. Déploiement sur Vercel

1. Poussez le code sur GitHub (dépôt privé ou public).
2. Sur <https://vercel.com/new>, importez le dépôt.
3. Vercel détecte Next.js automatiquement : laissez les réglages par défaut.
4. Dans **Environment Variables**, ajoutez les mêmes variables que dans `.env.local` :
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `BGG_API_TOKEN`
   - `NEXT_PUBLIC_SITE_URL` (l'URL Vercel, par exemple `https://meepletable.vercel.app`)
5. Cliquez sur **Deploy**.
6. Retournez dans Supabase → **Authentication → URL Configuration** et ajoutez l'URL de
   production (Site URL et Redirect URL `/auth/callback`).

À chaque `git push`, Vercel redéploie automatiquement.

---

## 9. Structure du projet

```
src/
  app/                 pages (App Router), Server Actions et Route Handlers
    collection/        grille, fiche d'un jeu, actions CRUD
    tournaments/       liste, création, tournoi, dashboard de stats
    api/bgg/           proxys serveur BoardGameGeek (search, game, hot)
  components/
    collection/        recherche BGG, ajout manuel, réglages
    design/            composants signature (fiche bristol, trombone, badge BGG)
    layout/            en-tête, navigation, pied de page
    tournaments/       lanceur de match, journal, graphiques
    trends/            bouton « Ajouter à ma collection »
    ui/                composants shadcn/ui
  lib/
    bgg/               client BoardGameGeek isolé (search, game, hot, cache)
    collection/        requêtes et types de la collection
    tournaments/       requêtes, stats, tirage au sort
    trends/            agrégats anonymes et liste « hot »
    supabase/          clients navigateur / serveur / admin, types
    utils.ts           utilitaire cn()
e2e/                   test Playwright du parcours tournoi
supabase/
  config.toml          configuration Supabase CLI
  migrations/          migrations SQL versionnées
  tests/               tests pgTAP d'isolation RLS
  seed.sql             données de démonstration
```

### Direction artistique

Les couleurs, typographies et ombres sont des **tokens** définis dans
`src/app/globals.css` (variables CSS + `@theme` Tailwind) : feutre `#223227`, papier
`#F2E9D3`, laiton `#C08A2E`, encre `#2B2013`, et huit couleurs de joueurs. Ne codez pas
ces valeurs en dur dans les composants.

---

## 10. Mentions

Les données de jeux proviennent de **BoardGameGeek**, affichées sans modification, dans le
cadre d'un usage **non commercial**. Le badge « Powered by BoardGameGeek » est affiché à
proximité des données concernées. MeepleTable n'est ni affilié ni sponsorisé par
BoardGameGeek.

MeepleTable — projet privé, usage non commercial.
