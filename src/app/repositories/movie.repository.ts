import { Injectable, inject } from '@angular/core';
import { MovieEntity } from '@models/entities/movie.entity';
import { UserMetadata } from '@models/entities/user-metadata';
import { GenreEntity } from '@models/entities/genre.entity';
import { UnresolvedMovieEntity } from '@models/entities/unresolved-movie.entity';
import { liveQuery } from 'dexie';
import { from, Observable } from 'rxjs';
import {AppDb} from '@services/database-service';
import {Genre} from '@models/common';
import { v4 as uuidv4 } from 'uuid';

@Injectable({ providedIn: 'root' })
export class MovieRepository {

  private db = inject(AppDb);

  // ============ MOVIES ============

  getAllMovies$(): Observable<MovieEntity[]> {
    return from(liveQuery(() => this.db.movies.toArray()));
  }

  async getAllMovies(): Promise<MovieEntity[]> {
    return this.db.movies.toArray();
  }

  async getMovieByTmdbId(tmdbId: number): Promise<MovieEntity | undefined> {
    return this.db.movies.where('tmdbId').equals(tmdbId).first();
  }

  async upsertMovie(data: Omit<MovieEntity, 'id'>): Promise<void> {
    const existing = await this.getMovieByTmdbId(data.tmdbId);
    if (!existing) {
      await this.db.movies.add({ ...data, id: uuidv4() });
    }
  }

  async updateMovie(
    tmdbId: number,
    changes: Partial<Omit<MovieEntity, 'id' | 'tmdbId'>>
  ): Promise<void> {
    const existing = await this.getMovieByTmdbId(tmdbId);
    if (existing?.id) {
      await this.db.movies.update(existing.id, changes);
    }
  }

  // ============ MOVIE METADATA ============

  getAllMetadata$(): Observable<UserMetadata[]> {
    return from(liveQuery(() => this.db.movieMetadata.toArray()));
  }

  getMetadataByTmdbId$(tmdbId: number): Observable<UserMetadata | undefined> {
    return from(liveQuery(() =>
      this.db.movieMetadata.where('tmdbId').equals(tmdbId).first()
    ));
  }

  async getMetadataByTmdbId(tmdbId: number): Promise<UserMetadata | undefined> {
    return this.db.movieMetadata.where('tmdbId').equals(tmdbId).first();
  }

  getOwnedTmdbIds$(): Observable<Set<number>> {
    return from(liveQuery(() =>
      this.db.movieMetadata
        .filter(m => m.isOwned)
        .toArray()
        .then(metas => new Set(metas.map(m => m.tmdbId)))
    ));
  }

  getWatchlistTmdbIds$(): Observable<Set<number>> {
    return from(liveQuery(() =>
      this.db.movieMetadata
        .filter(m => !m.isWatched)
        .toArray()
        .then(metas => new Set(metas.map(m => m.tmdbId)))
    ));
  }

  // upsertMetadata — ajouter l'uuid à l'add
  async upsertMetadata(data: Omit<UserMetadata, 'id'>): Promise<void> {
    const existing = await this.getMetadataByTmdbId(data.tmdbId);
    if (existing?.id) {
      await this.db.movieMetadata.update(existing.id, data);
    } else {
      await this.db.movieMetadata.add({ ...data, id: uuidv4() });
    }
  }

  async updateMetadata(tmdbId: number, changes: Partial<UserMetadata>): Promise<void> {
    const existing = await this.getMetadataByTmdbId(tmdbId);
    if (existing?.id) {
      await this.db.movieMetadata.update(existing.id, changes);
    }
  }

  // ============ GENRES ============

  getAllGenres$(): Observable<GenreEntity[]> {
    return from(liveQuery(() => this.db.genres.toArray()));
  }

  // upsertGenres — remplacer genre-${g.id} par uuid
  async upsertGenres(genres: Genre[]): Promise<void> {
    await this.db.genres.bulkPut(
      genres.map(g => ({
        id: String(g.id),  // "28" — stable, jamais de doublon
        tmdbId: g.id,
        name: g.name
      }))
    );
  }

  // ============ UNRESOLVED MOVIES ============

  getAllUnresolved$(): Observable<UnresolvedMovieEntity[]> {
    return from(liveQuery(() => this.db.unresolvedMovies.toArray()));
  }

  // addUnresolved — ajouter l'uuid
  async addUnresolved(data: Omit<UnresolvedMovieEntity, 'id'>): Promise<void> {
    await this.db.unresolvedMovies.add({ ...data, id: uuidv4() });
  }

  async deleteUnresolved(id: string): Promise<void> {
    await this.db.unresolvedMovies.delete(id);
  }

  // ============ WIPE & ÉTAT ============

  async isDatabaseEmpty(): Promise<boolean> {
    const [moviesCount, metadataCount, tvCount, tvMetadataCount, unresolvedCount, watchLogsCount] =
      await Promise.all([
        this.db.movies.count(),
        this.db.movieMetadata.count(),
        this.db.tvShows.count(),
        this.db.tvMetadata.count(),
        this.db.unresolvedMovies.count(),
        this.db.watchLogs.count(),
      ]);
    return (
      moviesCount === 0 &&
      metadataCount === 0 &&
      tvCount === 0 &&
      tvMetadataCount === 0 &&
      unresolvedCount === 0 &&
      watchLogsCount === 0
    );
  }

  async wipeAll(): Promise<void> {
    await this.db.transaction(
      'rw',
      [
        this.db.movies,
        this.db.movieMetadata,
        this.db.unresolvedMovies,
        this.db.genres,
        this.db.tvShows,
        this.db.tvMetadata,
        this.db.watchLogs,
      ],
      async () => {
        await Promise.all([
          this.db.movies.clear(),
          this.db.movieMetadata.clear(),
          this.db.unresolvedMovies.clear(),
          this.db.genres.clear(),
          this.db.tvShows.clear(),
          this.db.tvMetadata.clear(),
          this.db.watchLogs.clear(),
        ]);
      }
    );
  }
}
