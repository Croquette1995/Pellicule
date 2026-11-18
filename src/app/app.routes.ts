import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    // On utilise loadComponent au lieu de component
    loadComponent: () => import('./features/home/home').then(m => m.HomeComponent),
    data: { breadcrumb: 'Home' }
  },
  {
    path: 'films',
    data: { breadcrumb: 'Films' },
    children: [
      {
        path: '',
        loadComponent: () => import('./features/films/films').then(m => m.Films)
      },
    ]
  },
  {
    path: 'films/details/:id',
    loadComponent: () => import('./features/details/details').then(m => m.DetailsComponent)
  },
  {
    path: 'series',
    data: { breadcrumb: 'Séries' },
    children: [
      {
        path: '',
        loadComponent: () => import('./features/tv/tv-catalog/tv-catalog').then(m => m.TvCatalogComponent)
      },
    ]
  },
  {
    path: 'series/details/:id',
    loadComponent: () => import('./features/tv/tv-details/tv-details').then(m => m.TvDetailsComponent)
  },
  // Tes routes déjà optimisées
  {
    path: 'library',
    loadComponent: () => import("./features/library/library").then(m => m.Library),
  },
  {
    path: 'diary',
    loadComponent: () => import('./features/diary/diary').then(m => m.DiaryComponent),
    data: { breadcrumb: 'Journal' }
  },
  {
    path: 'stats',
    loadComponent: () => import('./features/stats/stats').then(m => m.StatsComponent),
    data: { breadcrumb: 'Observatoire' }
  },
  {
    path: 'unresolved',
    loadComponent: () => import("./features/unresolved-movies/unresolved-movies").then(m => m.UnresolvedMovies),
  },
  {
    path: 'people/details/:id',
    loadComponent: () => import('./features/person-details/person-details').then(m => m.PersonDetailsComponent)
  }
];
