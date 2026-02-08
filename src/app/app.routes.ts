import { Routes } from '@angular/router';
import { HomeComponent } from './features/home/home';
import { TestComponent } from './features/test/test';
import { DetailsComponent } from './features/details/details';

export const routes: Routes = [
  {
    path: '',
    component: HomeComponent,
    data: { breadcrumb: 'Home' }
  },
  {
    path: 'films',
    data: { breadcrumb: 'Films' },
    children: [
      {
        path: '',
        component: TestComponent
      },
      {
        path: 'details/:id',
        component: DetailsComponent,
        data: { breadcrumb: 'Details' }
      }
    ]
  },
  {
    path: 'library',
    loadComponent: () => import("./features/library/library").then(m => m.Library), 
    data: { breadcrumb: 'Library' }
  }

];