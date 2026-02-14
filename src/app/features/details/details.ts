import { Component, inject, signal, input, resource } from '@angular/core';
import { MovieService } from '../../services/movie';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { PersonDetails } from '../../models/person';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { Router } from '@angular/router';

@Component({
  selector: 'app-details',
  standalone: true,
  imports: [
    CurrencyPipe, DatePipe, MatProgressSpinnerModule,
    MatCardModule, MatIconModule, MatButtonModule, MatTableModule
  ],
  templateUrl: './details.html',
  styleUrl: './details.scss',
})
export class DetailsComponent {
  protected movieService = inject(MovieService);
  private router = inject(Router);

  // Signal Input provenant du Router (Angular 21)
  id = input.required<string>();

  // Ressource pour les détails du film
  movieResource = resource({
    params: () => ({ id: this.id() }),
    loader: ({ params }) => firstValueFrom(this.movieService.getDetailsMovie(Number(params.id)))
  });

  // Ressource pour le casting
  creditsResource = resource({
    params: () => ({ id: this.id() }),
    loader: ({ params }) => firstValueFrom(this.movieService.getMovieCast(Number(params.id)))
  });

  // Ressource pour les recommandations de films
  recommendationsResource = resource({
    params: () => ({ id: this.id() }),
    loader: ({ params }) => firstValueFrom(this.movieService.getMovieRecommendations(Number(params.id)))
  });

  // Signal pour les détails des acteurs (chargement manuel au clic)
  actorDetails = signal<PersonDetails[]>([]);
  isLoadingActors = signal(false);

  displayedColumns: string[] = ['actor', 'character'];

  async loadActorDetails() {
    // Utilisation de hasValue() comme type guard
    if (!this.creditsResource.hasValue()) return;

    const cast = this.creditsResource.value().cast;
    this.isLoadingActors.set(true);

    try {
      const topFive = cast.slice(0, 5);
      const details = await Promise.all(
        topFive.map(actor => firstValueFrom(this.movieService.getActorDetails(actor.id)))
      );
      this.actorDetails.set(details);
    } catch (e) {
      console.error("Erreur chargement acteurs", e);
    } finally {
      this.isLoadingActors.set(false);
    }
  }

  showMovieDetails(movieId: number) {
    this.router.navigate(['/films/details', movieId]);
  }
}
