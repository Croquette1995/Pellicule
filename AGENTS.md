# AGENTS.md — Règles d'ingénierie pour Pellicule

Ce document définit les règles strictes que tout agent IA (ou développeur) doit lire et respecter avant d'implémenter une issue sur **Pellicule**.

---

## 1. Règle d'or : Explorer avant d'implémenter

Avant de créer un nouveau fichier, composant, modèle ou service :
1. **Vérifier l'existant** : contrôler que la fonctionnalité, le type ou le composant n'existe pas déjà (même partiellement) dans `src/app/`.
   - Exemples déjà présents à connaître : `src/app/models/tv.ts` (`TVShow`), `UserMetadata.personalRating`, `src/app/ui/rating/rating.component.ts` (`ui-rating`), `src/app/ui/modal/modal.component.ts` (`ui-modal`), `ToastService` (`ui-toast`).
2. **Ne pas dupliquer** : réutiliser les composants UI, directives, services et helpers existants plutôt que de réécrire du HTML/CSS ou de la logique similaire.
3. **Rester dans le périmètre de l'issue** : ne pas refactoriser des parties non liées sans nécessité technique directe.

---

## 2. Stack & Architecture Angular 22

- **Framework** : Angular 22 — **Standalone Components uniquement** (pas de `NgModule`).
- **Détection de changement** : `ChangeDetectionStrategy.OnPush` obligatoire sur tout nouveau composant (et à appliquer lors de la refonte d'anciens composants encore en `Eager`).
- **Approche Signal-First obligatoire** :
  - Utiliser `signal()`, `computed()`, `effect()` (avec parcimonie), `input()`, `input.required()`, `output()`, `viewChild()`.
  - Utiliser `rxResource()` et `toSignal()` pour consommer les flux asynchrones (`TmdbApi`, Dexie `liveQuery`).
  - Éviter les `BehaviorSubject`, les `.subscribe()` manuels non nettoyés dans les composants, et les appels de méthodes coûteuses dans les templates.
- **Control Flow moderne** : utiliser `@if`, `@for (...; track ...)`, `@switch` (jamais `*ngIf` / `*ngFor`).
- **Feature Managers** : pour les écrans complexes avec état local (filtres, tri, pagination), isoler la logique dans un service `@Injectable()` dédié fourni au niveau du composant (`providers: [MonManager]`), sur le modèle de `src/app/features/library/library.manager.ts` et `src/app/features/films/films.manager.ts`.
- **Routing** : routes lazy-loadées via `loadComponent` dans `src/app/app.routes.ts`.
- **Aliases TypeScript** (définis dans `tsconfig.json`) : toujours préférer `@models/*` et `@services/*` aux chemins relatifs profonds.
- **Injection** : utiliser `inject(...)` plutôt que l'injection par constructeur.

---

## 3. Persistance Local-First (Dexie.js & Dexie Cloud)

- **Pattern Repository** : les composants et Feature Managers ne doivent pas requêter `AppDb` pour des mutations complexes ; passer par `src/app/repositories/` (ex. `MovieRepository`) et les services métier (`MovieService`).
- **Règle critique Dexie Cloud (Clés primaires)** :
  - Toujours utiliser des clés primaires `string` générées via `uuidv4()` (ou un ID string déterministe comme pour `genres`).
  - **Ne jamais utiliser d'auto-increment (`++id`)** sur une table synchronisée par Dexie Cloud.
- **Migrations de schéma** :
  - Toute modification des tables ou index dans `src/app/services/database-service.ts` (`AppDb`) doit **incrémenter le numéro de version** (`this.version(N)` — actuellement `25`) et préserver les données existantes.
- **Réactivité** : exposer les requêtes Dexie via `liveQuery(() => ...)` encapsulé dans `from(...)` pour intégration dans `toSignal()` ou `rxResource()`.

---

## 4. UI Kit, Directives & Design System (*Gazette / Risograph / Line-Art*)

### 4.1 Composants existants à réutiliser impérativement
Avant de coder un élément d'interface, consulter `src/app/ui/index.ts` et `src/app/features/shared/` :
- **UI Kit (`src/app/ui/`)** :
  - `ui-button` (`button/button.component.ts`)
  - `ui-modal` (`modal/modal.component.ts`)
  - `ui-input` (`input/input.component.ts`) & `ui-search-input` (`input/search-input.component.ts`)
  - `ui-rating` (`rating/rating.component.ts`)
  - `ui-chip` (`chip/chip.component.ts`) & `ui-badge` (`badge/badge.component.ts`)
  - `ui-checkbox` (`checkbox/checkbox.component.ts`) & `ui-switch` (`switch/switch.component.ts`)
  - `ui-view-toggle` (`view-toggle/view-toggle.component.ts`)
  - `ui-film-timeline` (`film-timeline/film-timeline.component.ts`)
  - `ui-toast` (`toast/toast.component.ts`) piloté par `ToastService` (`@services/toast.service`)
- **Composants partagés (`src/app/features/shared/`)** :
  - `MediaCardComponent` (`media-card/media-card.component.ts`)
  - `GenericListComponent` (`generic-list/generic-list.component.ts`)
  - `GenreBadgesComponent` (`genre-badges/genre-badges.ts`)
  - `MovieStatus` (`movie-status/movie-status.ts`)
  - `Paginator` (`paginator/paginator.ts`)
- **Directives d'animation (`src/app/directives/motion/index.ts`)** :
  - `MotionEnterDirective`, `MotionInViewDirective`, `MotionPressDirective`, `MotionStaggerDirective`.

### 4.2 Tokens visuels (`src/styles/styles.scss`)
Respecter l'identité visuelle *Gazette / Risograph / Line-Art* :
- **Palette** : `riso-paper` (`#FAF6EE`), `riso-ink` (`#1D1A16`), `riso-rust` (`#C44D34`), `riso-clay` (`#8C3D28`), `riso-muted` (`#766F64`), `riso-sand` (`#EFE9DA`), `riso-border` (`#38322A`).
- **Typographies** : `font-serifhead` (titres Fraunces), `font-editorial` (texte Newsreader), `font-mono` (labels/métadonnées JetBrains Mono), `font-sans` (Inter).
- **Classes signatures** : `.bg-paper-grain`, `.riso-dots`, `.line-art-border`, `.line-art-dashed`, `.shadow-line-art`, `.shadow-line-art-sm`, `.shadow-line-art-rust`, `.stamp-seal`.
- **Langue de l'UI** : **Français**, avec un ton éditorial/archive cinéphile cohérent avec l'existant.

---

## 5. Multi-plateforme, Web Workers & Sécurité

- **Web vs Mobile (Capacitor 8 Android)** : utiliser `PlatformService` (`@services/platform`) et vérifier la disponibilité des APIs navigateur (`'showDirectoryPicker' in window`, `'gpu' in navigator`) avant de les appeler, avec un fallback propre.
- **Tâches lourdes (IA / Parsing massif)** : exécuter l'inférence ML (ex. Transformers.js / EmbeddingGemma) dans un **Web Worker** pour ne jamais bloquer le thread principal Angular.
- **Secrets** : ne **jamais** hardcoder de clés API, tokens Bearer ou secrets dans le code source, et ne jamais commiter `dexie-cloud.key` ou des fichiers `.env`.

---

## 6. Critères de validation avant de conclure une issue

Toute PR / implémentation doit passer les vérifications suivantes :
1. **Build production** sans erreur : `npm run build`
2. **Tests unitaires** au vert : `npx ng test --watch=false`
3. **Tests ajoutés/mis à jour** : toute nouvelle logique métier (service, repository, manager, utilitaire) et tout correctif de bug doit être couvert par des tests Vitest (`.spec.ts`).
4. **TypeScript strict** : aucun `@ts-ignore` ni `any` injustifié (`strict: true`, `strictTemplates: true`).
