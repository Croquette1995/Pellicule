import { Component, computed, inject, signal, WritableSignal, ChangeDetectionStrategy } from '@angular/core';
import { MovieService } from '@services/movie';
import { FileSystemService } from '@services/file-system';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { from } from 'rxjs';
import { liveQuery } from 'dexie';
import { AppDb } from '@services/database-service';
import {TmdbApi} from '@services/api/tmdb-api.service';

@Component({
  selector: 'app-films',
  imports: [],
  templateUrl: './films.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './films.scss',
})
export class Films {

  protected movieService = inject(MovieService);
  private fileSystemService = inject(FileSystemService);
  private db = inject(AppDb);
  protected tmdbApi = inject(TmdbApi);

  // ============ RECHERCHE ============
  movieTitle: WritableSignal<string> = signal('');
  isSearchValid = computed(() => this.movieTitle().length >= 3);

  searchResource = rxResource({
    params: () => ({ query: this.movieTitle() }),
    stream: ({ params }) => {
      if (params.query.length < 3) return from(Promise.resolve([]));
      this.movieService.searchQuery.set(params.query);
      return from(Promise.resolve(this.movieService.searchMoviesResource.value() ?? []));
    }
  });

  // Films déjà possédés (pour afficher un badge)
  ownedTmdbIds = toSignal(
    from(liveQuery(() =>
      this.db.userMetadata
        .filter(m => m.isOwned)
        .toArray()
        .then(metas => new Set(metas.map(m => m.tmdbId)))
    )),
    { initialValue: new Set<number>() }
  );

  searchResults = computed(() => this.movieService.searchMoviesResource.value() ?? []);
  isSearchLoading = computed(() => this.movieService.searchMoviesResource.isLoading());

  isOwned(tmdbId: number): boolean {
    return this.ownedTmdbIds().has(tmdbId);
  }

  // ============ ACTIONS ============
  clearSearch(): void {
    this.movieTitle.set('');
    this.movieService.searchQuery.set('');
  }

  async addToCollection(tmdbId: number): Promise<void> {
    await this.movieService.toggleOwned(tmdbId);
  }

  navigateToDetails(movieId: number): void {
    this.movieService.navigateToMovie(movieId);
  }

  // ============ FILE SYSTEM (ne pas toucher) ============
  async loadLibrary() {
    try {
      const allFiles = await this.fileSystemService.openFilePicker();
      await this.movieService.syncLocalLibrary(allFiles.sort());
      console.log(`${allFiles.length} films chargés avec succès.`);
    } catch (err) {
      console.error('Action annulée ou erreur de lecture', err);
    }
  }
}
