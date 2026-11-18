# Pellicule — Gazette & Risograph Line-Art

[![CI](https://github.com/Croquette1995/Pellicule/actions/workflows/ci.yml/badge.svg)](https://github.com/Croquette1995/Pellicule/actions/workflows/ci.yml)
![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Dexie.js 4](https://img.shields.io/badge/Dexie.js-4_%2B_Cloud-3B82F6)
![Vitest 4](https://img.shields.io/badge/Vitest-4-6E9F18?logo=vitest&logoColor=white)
![Capacitor 8](https://img.shields.io/badge/Capacitor-8_Android-119EFF?logo=capacitor&logoColor=white)

> **FR** — **Pellicule** est une archive cinéphile personnelle **Local-First** (Web & Android), habillée d'une direction artistique *Gazette / Risograph / Line-Art*. Elle combine scan de vidéothèque locale, enrichissement TMDB sécurisé par un proxy Edge, journal de visionnage, observatoire statistique et synchronisation cloud multi-appareils.
>
> **EN** — **Pellicule** is a **Local-First** personal film & series archive (Web & Android) featuring a *Gazette / Risograph / Line-Art* editorial design system. It combines local video library scanning, Edge-proxied TMDB enrichment, a watch diary, cinéphile analytics, and cross-device cloud sync.

---

## Accès rapide / Quick Access

- **Web (Local)** : cloner le dépôt et lancer `npm start` (voir [Installation & Commandes](#installation--commandes--setup--commands)). Un mode **Édition Démo** en 1 clic permet d'explorer immédiatement une bibliothèque pré-remplie sans compte personnel.
- **Android (APK)** : les builds Android sont disponibles dans les **[GitHub Releases](https://github.com/Croquette1995/Pellicule/releases)** du dépôt.

---

## Fonctionnalités clés / Key Features

| Fonctionnalité / Feature | Description (FR) | Description (EN) |
| :--- | :--- | :--- |
| **Scan de vidéothèque locale** | Sélection de dossiers via File System Access API (`showDirectoryPicker`), fallback `<input webkitdirectory>` Web, et `@capacitor/filesystem` sur Android. Parsing intelligent des noms scène/NAS (`parseMediaFilename`). | Folder scanning via File System Access API (`showDirectoryPicker`), Web `<input webkitdirectory>` fallback, and `@capacitor/filesystem` on Android. Smart scene/NAS filename parsing (`parseMediaFilename`). |
| **Résolution des cas ambigus** | File d'attente dédiée (`/unresolved`) pour les fichiers sans correspondance automatique fiable, avec suggestions TMDB et recherche manuelle. | Dedicated resolution queue (`/unresolved`) for uncertain filename matches, featuring TMDB suggestions and manual search. |
| **Catalogue Films & Séries TV** | Exploration TMDB (`/films`, `/series`), gestion de possession (`isOwned`), watchlist, notation personnelle (`personalRating`), suivi d'épisodes vus et recherche floue locale (`Fuse.js`). | TMDB browsing (`/films`, `/series`), ownership tracking (`isOwned`), watchlist, personal rating (`personalRating`), TV episode tracking, and local fuzzy search (`Fuse.js`). |
| **Journal & Observatoire** | Journal chronologique des visionnages (`/diary`, pellicule 35mm + contexte cinéma/maison) et statistiques cinéphiles (`/stats` : décennies, genres, complétion, temps cumulé). | Chronological watch diary (`/diary`, 35mm filmstrip + cinema/home context) and cinéphile analytics (`/stats`: decades, genres, completion rate, total runtime). |
| **Sync Local-First & Mode Démo** | Stockage IndexedDB réactif (**Dexie 4**) avec synchronisation **Dexie Cloud** (authentification OTP sans mot de passe) et mode **Édition Démo** (`DemoService`) en 1 clic. | Reactive IndexedDB storage (**Dexie 4**) with **Dexie Cloud** sync (passwordless OTP auth) and 1-click **Demo Edition** (`DemoService`). |
| **Support mobile Android** | Application hybride **Capacitor 8** : gestion du bouton retour natif, *Safe Areas* CSS/système (`SafeAreaDirective`) et navigation adaptative Navbar / Bottom Dock. | **Capacitor 8** hybrid app: native back button handling, CSS/system *Safe Areas* (`SafeAreaDirective`), and adaptive Navbar / Bottom Dock. |

---

## Captures d'écran / Screenshots

### Version Desktop

| Accueil / Home | Bibliothèque / Library |
| :---: | :---: |
| ![Pellicule Home Desktop](docs/screenshots/home-desktop.png) | ![Pellicule Library Desktop](docs/screenshots/library-desktop.png) |

| Journal / Watch Diary | Observatoire / Stats |
| :---: | :---: |
| ![Pellicule Diary Desktop](docs/screenshots/diary-desktop.png) | ![Pellicule Stats Desktop](docs/screenshots/stats-desktop.png) |

### Version Mobile (Android / Viewport étroit)

| Accueil Mobile / Mobile Home | Bibliothèque Mobile / Mobile Library |
| :---: | :---: |
| ![Pellicule Home Mobile](docs/screenshots/home-mobile.png) | ![Pellicule Library Mobile](docs/screenshots/library-mobile.png) |

---

## Architecture & Choix techniques / Architecture & Technical Decisions

### Flux de données réactif / Reactive Data Flow

```mermaid
flowchart LR
  UI["Composants Standalone (OnPush)"] -->|lit Signals / vm| FM["Feature Managers (LibraryManager, FilmsManager, DiaryManager, StatsManager)"]
  FM -->|actions| SVC["Services Métier (MovieService, TvService, DemoService, FileSystemService)"]
  FM -->|toSignal| REPO["Repositories (MovieRepository, TvRepository, WatchLogRepository)"]
  SVC -->|mutations| REPO
  SVC -->|rxResource| API["TmdbApi + TmdbConfigService"]
  API -->|HTTPS sans secret client| CF["Cloudflare Worker (worker/tmdb-proxy.ts)"]
  CF -->|Bearer Token serveur| TMDB["API TMDB v3"]
  REPO -->|liveQuery| DB["AppDb (Dexie 4 / IndexedDB v29)"]
  DB <-->|Sync bidirectionnelle| CLOUD["Dexie Cloud"]
```

### Décisions d'ingénierie / Engineering Rationale

1. **Pourquoi une architecture Local-First (Dexie 4 + Dexie Cloud) ? / Why Local-First?**
   - **FR** : Toutes les lectures d'interface (filtres, tris, recherche floue `Fuse.js`, statistiques) s'exécutent localement sur IndexedDB en ~0 ms, garantissant une expérience fluide même hors-ligne (notamment sur Android). La synchronisation bidirectionnelle vers **Dexie Cloud** est transparente et repose sur des clés primaires UUID `string` (`uuidv4()`) avec migrations de schéma versionnées (`AppDb` actuellement en **version 29**).
   - **EN** : All UI reads (filtering, sorting, `Fuse.js` fuzzy search, analytics) run locally against IndexedDB in ~0 ms, enabling full offline resilience (especially on Android). Bidirectional sync with **Dexie Cloud** is transparent, backed by `string` UUID primary keys (`uuidv4()`) and versioned schema migrations (`AppDb` currently at **v29**).

2. **Pourquoi `Signals` + `rxResource()` + `Feature Managers` plutôt que NgRx ? / Why Signals + rxResource over NgRx?**
   - **FR** : **Angular 22** permet de supprimer le boilerplate Redux (actions, reducers, selectors, effects) tout en conservant une architecture strictement découplée :
     - **`TmdbApi` + `rxResource()`** : gère automatiquement l'annulation des requêtes HTTP à la frappe, les états de chargement et les erreurs à partir de paramètres réactifs (`Signal`).
     - **`AppDb` + `liveQuery` + `toSignal()`** : transforme chaque requête IndexedDB en signal Angular réactif consommé dans des `computed()`.
     - **`Feature Managers`** (`@Injectable()` scopés au composant) : isolent la logique d'état d'écran (filtres, pagination, ViewModel `vm`) hors des composants `OnPush`.
   - **EN** : **Angular 22** eliminates Redux boilerplate while preserving strict separation of concerns: `rxResource()` handles reactive HTTP cancellation and loading states for TMDB calls, `toSignal(from(liveQuery(...)))` turns IndexedDB queries into reactive signals, and component-scoped `Feature Managers` encapsulate view state (`vm`) away from `OnPush` components.

3. **Externalisation des secrets TMDB via Cloudflare Worker / Zero Client Secrets**
   - **FR** : Aucun jeton API TMDB n'est embarqué dans le bundle client (`environment.ts` cible le proxy public `tmdbProxyUrl`). Le micro-proxy [`worker/tmdb-proxy.ts`](worker/tmdb-proxy.ts) injecte `TMDB_READ_ACCESS_TOKEN` côté serveur, applique une liste blanche stricte des routes `GET`, vérifie `Origin` (CORS), met en cache en Edge et protège contre les abus via un Durable Object SQLite (`IpGuard` : rate limiting + bannissement progressif).
   - **EN** : No TMDB token is shipped in the client bundle (`environment.ts` points to `tmdbProxyUrl`). [`worker/tmdb-proxy.ts`](worker/tmdb-proxy.ts) injects `TMDB_READ_ACCESS_TOKEN` server-side, enforces a strict `GET` route allowlist, checks `Origin` (CORS), caches at the Edge, and applies IP rate limiting & progressive bans via a SQLite Durable Object (`IpGuard`).

4. **Design System custom Tailwind v4 (*Gazette / Risograph / Line-Art*)**
   - **FR** : Configuré directement via `@theme` dans [`src/styles/styles.scss`](src/styles/styles.scss) sans librairie CSS tierce : palette papier & encre (`riso-paper`, `riso-ink`, `riso-rust`, `riso-clay`, `riso-sand`), typographies éditoriales (`Fraunces`, `Newsreader`, `JetBrains Mono`, `Inter`), textures et ombres linotypes (`.bg-paper-grain`, `.riso-dots`, `.line-art-border`, `.shadow-line-art`, `.stamp-seal`) et UI Kit maison (`src/app/ui/`).
   - **EN** : Built with Tailwind CSS v4 `@theme` tokens in [`src/styles/styles.scss`](src/styles/styles.scss) with zero third-party UI framework: paper & ink palette, editorial typography (`Fraunces`, `Newsreader`, `JetBrains Mono`, `Inter`), risograph textures & hard-offset shadows, and a custom standalone UI Kit (`src/app/ui/`).

---

## Structure du projet / Project Structure

```text
.
├── .github/workflows/ci.yml   # Pipeline CI GitHub Actions (Vitest + ng build)
├── android/                   # Projet natif Capacitor 8 Android
├── docs/screenshots/          # Captures d'écran Desktop & Mobile
├── src/app/
│   ├── directives/motion/     # Directives d'animation (Motion library)
│   ├── features/              # Pages Standalone lazy-loadées (home, films, series, library, diary, stats, unresolved, auth)
│   ├── models/                # Modèles métier & entités Dexie
│   ├── repositories/          # Couche d'accès IndexedDB (liveQuery + UUID)
│   ├── services/              # Services métier, TMDB API/Config, FileSystem, Demo, Auth, Platform
│   ├── ui/                    # UI Kit Risograph réutilisable (ui-button, ui-modal, ui-chip, ui-toast, safe-area...)
│   └── utils/                 # Parsing de noms de fichiers vidéo & utilitaires dates/nombres
└── worker/                    # Proxy Edge Cloudflare Worker (protection du token TMDB v4)
```

---

## Installation & Commandes / Setup & Commands

### Prérequis / Prerequisites

- **Node.js** : `>= 22.22.3` ou `>= 24.15.0` (Node **24 LTS** recommandé, requis par `@angular/cli` 22)
- **npm** : `11.x`
- *(Optionnel — auto-hébergement TMDB)* : un jeton TMDB v4 (`TMDB_READ_ACCESS_TOKEN`) pour déployer votre propre instance de `worker/` (voir [`worker/README.md`](worker/README.md)) ou à renseigner dans `src/environments/environment*.ts` (voir [`.env.example`](.env.example)).
- *(Optionnel — Android)* : Android Studio / Android SDK pour compiler l'APK localement.

### Lancer l'application Web en local / Run Locally

```bash
# 1. Cloner le dépôt / Clone the repository
git clone https://github.com/Croquette1995/Pellicule.git
cd Pellicule

# 2. Installer les dépendances / Install dependencies
npm ci

# 3. Démarrer le serveur de développement / Start dev server (http://localhost:4200)
npm start
```

### Tests & Build de production / Tests & Production Build

```bash
# Exécuter la suite de tests unitaires (Vitest, sans mode watch)
npx ng test --watch=false

# Compiler le build de production (dist/test-angular/browser)
npm run build
```

### Build Android (Capacitor 8)

```bash
# Synchroniser le build web vers le projet Android et ouvrir Android Studio
npm run build && npx cap sync android && npx cap open android

# Ou générer directement l'APK debug via Gradle
cd android && ./gradlew assembleDebug
```
