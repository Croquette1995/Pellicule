import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MovieService } from '../../services/movie';
import { AsyncPipe, DatePipe, CurrencyPipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Observable, switchMap } from 'rxjs';
import { MovieDetails } from '../../models/movie';
import { Credits, PersonDetails } from '../../models/person';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableModule } from '@angular/material/table';

@Component({
  selector: 'app-details',
  imports: [CurrencyPipe, DatePipe, AsyncPipe, MatProgressSpinnerModule, MatCardModule, MatIconModule, MatButtonModule, MatTabsModule, MatTableModule],
  templateUrl: './details.html',
  styleUrl: './details.scss',
})
export class DetailsComponent {
  private movieService = inject(MovieService);
  private route = inject(ActivatedRoute);
  
  // Ressources pour les données
  movieResource = rxResource({
    request: () => ({ id: this.route.snapshot.paramMap.get('id') }),
    loader: ({ request }) => 
      this.movieService.getDetailsMovie(Number(request.id))
  });

  creditsResource = rxResource({
    request: () => ({ id: this.route.snapshot.paramMap.get('id') }),
    loader: ({ request }) => 
      this.movieService.getMovieCast(Number(request.id))
  });

  // Tableau pour stocker les détails des acteurs
  actorDetails = signal<PersonDetails[]>([]);
  
  // Méthode pour charger les détails des acteurs
  loadActorDetails() {
    const credits = this.creditsResource.value();
    if (credits && credits.cast.length > 0) {
      // Charger les détails des 5 premiers acteurs
      const actorIds = credits.cast.slice(0, 5).map(actor => actor.id);
      const actorDetails$ = actorIds.map(id => 
        this.movieService.getActorDetails(id)
      );
      
      // Combiner les observables
      Promise.all(actorDetails$.map(obs => obs.toPromise()))
        .then(details => {
          this.actorDetails.set(details.filter(d => d !== undefined) as PersonDetails[]);
        })
        .catch(error => {
          console.error('Erreur lors du chargement des détails des acteurs:', error);
        });
    }
  }
}
