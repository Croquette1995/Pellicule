# Pellicule

[![CI](https://github.com/Croquette1995/Pellicule/actions/workflows/ci.yml/badge.svg)](https://github.com/Croquette1995/Pellicule/actions/workflows/ci.yml)
![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Dexie.js 4](https://img.shields.io/badge/Dexie.js-4_%2B_Cloud-3B82F6)
![Vitest 4](https://img.shields.io/badge/Vitest-4-6E9F18?logo=vitest&logoColor=white)
![Capacitor 8](https://img.shields.io/badge/Capacitor-8_Android-119EFF?logo=capacitor&logoColor=white)

> **FR** — **Pellicule** est une application **Offline-First** de gestion de bibliothèque de films et séries (Web & Android). Elle permet de scanner une vidéothèque locale, d'enrichir les fiches via TMDB, de tenir un journal de visionnage, de consulter des statistiques et de synchroniser ses données entre appareils.
>
> **EN** — **Pellicule** is an **Offline-First** personal movie & series library manager (Web & Android). It combines local video folder scanning, TMDB metadata enrichment, a watch diary, library statistics, and cross-device cloud sync.

---

## Accès rapide / Quick Access

- **Web (Local)** : cloner le dépôt et lancer `npm start` (voir [Installation & Commandes](#installation--commandes--setup--commands)). Un **mode démo** en 1 clic permet de tester l'application avec une bibliothèque pré-remplie sans compte.
- **Android (APK)** : les builds Android sont disponibles dans les **[GitHub Releases](https://github.com/Croquette1995/Pellicule/releases)**.

---

## Fonctionnalités / Features

| Fonctionnalité / Feature | Description (FR) | Description (EN) |
| :--- | :--- | :--- |
| **Scan de vidéothèque locale** | Importation de dossiers locaux (File System Access API, `<input webkitdirectory>` sur Web, `@capacitor/filesystem` sur Android) et parsing des noms de fichiers. | Local folder scanning (File System Access API, Web `<input webkitdirectory>`, `@capacitor/filesystem` on Android) with filename parsing. |
| **Résolution des fichiers ambigus** | File dédiée (`/unresolved`) pour associer manuellement les fichiers non reconnus automatiquement à un film TMDB. | Dedicated queue (`/unresolved`) to manually match unrecognized filenames to TMDB entries. |
| **Catalogue Films & Séries** | Recherche TMDB (`/films`, `/series`), gestion des titres possédés, liste à voir, notes personnelles, suivi d'épisodes et recherche locale (`Fuse.js`). | TMDB search (`/films`, `/series`), owned & watchlist tracking, personal ratings, episode progress, and local fuzzy search (`Fuse.js`). |
| **Journal & Statistiques** | Historique chronologique des visionnages (`/diary`) et statistiques de la bibliothèque (`/stats` : décennies, genres, temps total, comparaison de notes). | Chronological watch diary (`/diary`) and library statistics (`/stats`: decades, genres, total runtime, rating comparison). |
| **Offline-First & Synchro Cloud** | Base locale IndexedDB (**Dexie 4**) réactive hors-ligne, synchronisée automatiquement via **Dexie Cloud** (connexion OTP sans mot de passe) et mode démo en 1 clic. | Offline-first IndexedDB storage (**Dexie 4**) with automatic **Dexie Cloud** sync (passwordless OTP auth) and 1-click demo mode. |
| **Application Android** | Empaquetage **Capacitor 8** avec gestion du bouton retour natif, *Safe Areas* et navigation adaptée au mobile. | **Capacitor 8** Android app with native back button support, *Safe Areas*, and mobile navigation. |

---

## Captures d'écran / Screenshots

### Desktop

| Accueil / Home | Bibliothèque / Library |
| :---: | :---: |
| ![Pellicule Home Desktop](docs/screenshots/home-desktop.png) | ![Pellicule Library Desktop](docs/screenshots/library-desktop.png) |

| Journal / Watch Diary | Statistiques / Stats |
| :---: | :---: |
| ![Pellicule Diary Desktop](docs/screenshots/diary-desktop.png) | ![Pellicule Stats Desktop](docs/screenshots/stats-desktop.png) |

### Mobile (Android)

| Accueil Mobile / Mobile Home | Bibliothèque Mobile / Mobile Library |
| :---: | :---: |
| ![Pellicule Home Mobile](docs/screenshots/home-mobile.png) | ![Pellicule Library Mobile](docs/screenshots/library-mobile.png) |

---

## Architecture & Technologies

### Flux de données / Data Flow

```mermaid
flowchart LR
  UI["Composants Standalone (OnPush)"] -->|Signals / vm| FM["Feature Managers"]
  FM -->|actions| SVC["Services Métier"]
  FM -->|toSignal| REPO["Repositories"]
  SVC -->|mutations| REPO
  SVC -->|rxResource| API["TmdbApi"]
  API -->|HTTPS| CF["Cloudflare Worker (worker/tmdb-proxy.ts)"]
  CF --> TMDB["API TMDB v3"]
  REPO -->|liveQuery| DB["AppDb (Dexie 4 / IndexedDB)"]
  DB <-->|Sync bidirectionnelle| CLOUD["Dexie Cloud"]
```

### Stack technique / Tech Stack

- **Angular 22 (Standalone, Signals, `rxResource`)** : gestion d'état réactive sans boilerplate Redux.
- **Dexie 4 + Dexie Cloud** : stockage **Offline-First** dans IndexedDB (lectures locales instantanées, fonctionnement hors-ligne) avec synchronisation cloud bidirectionnelle multi-appareils.
- **Tailwind CSS v4** : styling utilitaire rapide et thème personnalisé sans dépendance CSS tierce.
- **Cloudflare Worker (`worker/tmdb-proxy.ts`)** : proxy Edge devant l'API TMDB avec mise en cache et limitation de débit.
- **Capacitor 8** : portage Android natif depuis la même base de code Web.
- **Vitest 4** : suite de tests unitaires rapide.

---

## Structure du projet / Project Structure

```text
.
├── .github/workflows/ci.yml   # CI GitHub Actions (Vitest + ng build)
├── android/                   # Projet Android Capacitor 8
├── docs/screenshots/          # Captures d'écran Desktop & Mobile
├── src/app/
│   ├── directives/motion/     # Directives d'animation
│   ├── features/              # Pages Standalone lazy-loadées (home, films, series, library, diary, stats, unresolved, auth)
│   ├── models/                # Modèles métier & entités Dexie
│   ├── repositories/          # Accès IndexedDB (liveQuery + UUID)
│   ├── services/              # Services métier, TMDB, FileSystem, Demo, Auth, Platform
│   ├── ui/                    # Composants UI réutilisables
│   └── utils/                 # Parsing de noms de fichiers vidéo & utilitaires
└── worker/                    # Proxy Cloudflare Worker pour l'API TMDB
```

---

## Installation & Commandes / Setup & Commands

### Prérequis / Prerequisites

- **Node.js** : `>= 22.22.3` ou `>= 24.15.0` (Node **24 LTS** recommandé)
- **npm** : `11.x`
- *(Optionnel — auto-hébergement TMDB)* : un jeton TMDB (`TMDB_READ_ACCESS_TOKEN`) pour déployer `worker/` (voir [`worker/README.md`](worker/README.md)) ou à configurer dans `src/environments/environment*.ts` (voir [`.env.example`](.env.example)).
- *(Optionnel — Android)* : Android Studio / Android SDK pour compiler l'APK localement.

### Lancer en local / Run Locally

```bash
git clone https://github.com/Croquette1995/Pellicule.git
cd Pellicule
npm ci
npm start
```

L'application est accessible sur `http://localhost:4200`.

### Tests & Build / Tests & Build

```bash
# Tests unitaires (Vitest)
npx ng test --watch=false

# Build de production
npm run build
```

### Build Android (Capacitor 8)

```bash
# Synchroniser le build web vers Android et ouvrir Android Studio
npm run build && npx cap sync android && npx cap open android

# Ou générer directement l'APK debug via Gradle
cd android && ./gradlew assembleDebug
```
