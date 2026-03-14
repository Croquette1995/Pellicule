import { Injectable, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { of, map } from 'rxjs';
import { TmdbApi } from '@services/api/tmdb-api.service';

@Injectable({ providedIn: 'root' })
export class PeopleService {

  private api = inject(TmdbApi);


  // ============ SIGNALS D'ÉTAT ============

  searchQuery = signal<string>('');
  currentPersonId = signal<number | null>(null);

  // ============ SEARCH ============

  searchPeopleResource = rxResource({
    params: () => ({ query: this.searchQuery() }),
    stream: ({ params }) => {
      if (!params.query.trim()) return of([]);
      return this.api.searchPeople(params.query).pipe(map(r => r.results));
    }
  });

  // ============ RESOURCES DE LA PERSONNE COURANTE ============

  personDetailsResource = rxResource({
    params: () => ({ id: this.currentPersonId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.api.getPersonDetails(params.id);
    }
  });

  personMovieCreditsResource = rxResource({
    params: () => ({ id: this.currentPersonId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.api.getPersonMovieCredits(params.id).pipe(
        map(r => {
          const cast = r.cast.map(m => ({ ...m, role: m.character || null }));
          const crew = r.crew.map(m => ({ ...m, role: m.job || null }));
          const merged = [...cast, ...crew];
          const unique = [...new Map(merged.map(m => [m.id, m])).values()];
          return unique
            .filter(m => m.release_date)
            .sort((a, b) => new Date(b.release_date).getTime() - new Date(a.release_date).getTime());
        })
      );
    }
  });

  personTvCreditsResource = rxResource({
    params: () => ({ id: this.currentPersonId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.api.getPersonTvCredits(params.id).pipe(
        map(r => r.cast
          .filter(s => s.first_air_date)
          .sort((a, b) => new Date(b.first_air_date).getTime() - new Date(a.first_air_date).getTime())
        )
      );
    }
  });
}
