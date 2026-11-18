import {inject, Injectable} from '@angular/core';
import {Router} from '@angular/router';

@Injectable({ providedIn: 'root' })
export class NavigationService {

  private router = inject(Router);

  navigateToPerson(personId: number): void {
    this.router.navigate(['/people/details', personId]);
  }

  navigateToMovie(movieId: number): void {
    this.router.navigate(['/films/details', movieId]);
  }

  navigateToTv(tvId: number): void {
    this.router.navigate(['/series/details', tvId]);
  }
}
