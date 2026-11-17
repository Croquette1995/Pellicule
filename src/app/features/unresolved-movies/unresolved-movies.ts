import {Component, computed, inject, OnInit, Signal, signal, ChangeDetectionStrategy} from '@angular/core';
import {AppDb} from '@services/database-service';
import {MovieService} from '@services/movie';
import {UnresolvedMovieEntity} from '@models/entities/unresolved-movie.entity';
import {DatePipe} from '@angular/common';
import {Movie} from '@models/movie';
import {rxResource, toSignal} from '@angular/core/rxjs-interop';
import {liveQuery} from 'dexie';
import {from} from 'rxjs';
import {TmdbApi} from '@services/api/tmdb-api.service';

@Component({
  selector: 'app-unresolved-movies',
  imports: [
    DatePipe
  ],
  templateUrl: './unresolved-movies.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './unresolved-movies.scss',
})
export class UnresolvedMovies {

  private db = inject(AppDb);
  protected tmdbApi = inject(TmdbApi);
  protected movieService = inject(MovieService);
  results = computed(() =>
    this.movieService.searchMoviesResource.value()?.slice(0, 5) ?? []
  );
  unresolvedMoviesResource = rxResource({
    stream: () => from(liveQuery(() => this.db.unresolvedMovies.toArray()))
  });
  searchResults = signal<Map<string, Movie[]>>(new Map());

  async confirmSelection(unresolved: UnresolvedMovieEntity, movie: Movie) {
    try {
      await this.movieService.resolveUnresolvedMovie(unresolved, movie);
      // Optionnel: Un petit toast de succès ici ?
    } catch (e) {
      // Afficher une alerte DaisyUI en cas d'erreur
    }
  }

  async onSearch(item: UnresolvedMovieEntity, query: string) {
    this.movieService.searchQuery.set(query);
    // On attend la fin de la recherche
    const results = this.movieService.searchMoviesResource.value()?.slice(0, 5) ?? [];
    this.searchResults.update(map => {
      const newMap = new Map(map);
      newMap.set(item.id!, results);
      return newMap;
    });
  }

  getResultsForItem(itemId: string): Movie[] {
    return this.searchResults().get(itemId) ?? [];
  }

  getMergedSuggestions(item: UnresolvedMovieEntity): Movie[] {
    return [...(item.suggestions ?? []), ...this.results()];
  }

  async getSame(movie: Movie): Promise<boolean>{
    const movies = await this.db.movies.toArray();
    const movieExists = movies.find(m => m.tmdbId === movie.id);

    return movieExists ? true : false;
  }

  // On crée un Signal qui contient un Set de tous les tmdbId en base
  existingTmdbIds = toSignal(
    from(liveQuery(() =>
  // OU si tmdbId n'est PAS la PK :
    this.db.movies.toArray().then(movies => new Set(movies.map(m => m.tmdbId)))
    )),
    { initialValue: new Set<number>() }
  );

  // Fonction synchrone pour le template
  isAlreadyInDb(tmdbId: number): boolean {
    return this.existingTmdbIds().has(tmdbId);
  }

}
