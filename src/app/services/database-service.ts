import { Injectable } from '@angular/core';
import Dexie, { Table, Transaction } from 'dexie';
import { MovieEntity } from '../models/entities/movie.entity';
import { UserMetadata } from '../models/entities/user-metadata';
import { GenreEntity } from '../models/entities/genre.entity';
import { TvShowEntity } from '../models/entities/tv-show.entity';
import { TvMetadata } from '../models/entities/tv-metadata';
import { dexieCloud } from 'dexie-cloud-addon';
import * as cloudConfig from '../../../dexie-cloud.json';
import { UnresolvedMovieEntity } from '../models/entities/unresolved-movie.entity';
import { WatchLogEntity } from '../models/entities/watch-log.entity';
import { v4 as uuidv4 } from 'uuid';

@Injectable({
  providedIn: 'root',
})
export class AppDb extends Dexie {
  movies!: Table<MovieEntity>;
  genres!: Table<GenreEntity>;
  movieMetadata!: Table<UserMetadata>;
  unresolvedMovies!: Table<UnresolvedMovieEntity>;
  tvShows!: Table<TvShowEntity>;
  tvMetadata!: Table<TvMetadata>;
  watchLogs!: Table<WatchLogEntity>;

  constructor() {
    super('MyCinemaDB', { addons: [dexieCloud] });

    this.version(25).stores({
      movies: 'id, tmdbId, title, *genreIds',
      genres: 'id, tmdbId, name',
      userMetadata: 'id, tmdbId, isOwned, isWatched, filePath',
      unresolvedMovies: 'id, fileName, title, year',
    });

    this.version(26).stores({
      movies: 'id, tmdbId, title, *genreIds',
      genres: 'id, tmdbId, name',
      userMetadata: 'id, tmdbId, isOwned, isWatched, filePath',
      unresolvedMovies: 'id, fileName, title, year',
      tvShows: 'id, tmdbId, name, *genreIds',
      tvMetadata: 'id, tmdbId, status, *watchedEpisodes, isOwned',
    });

    this.version(27)
      .stores({
        movies: 'id, tmdbId, title, *genreIds',
        genres: 'id, tmdbId, name',
        userMetadata: null,
        movieMetadata: 'id, tmdbId, isOwned, isWatched, filePath',
        unresolvedMovies: 'id, fileName, title, year',
        tvShows: 'id, tmdbId, name, *genreIds',
        tvMetadata: 'id, tmdbId, status, *watchedEpisodes, isOwned',
      })
      .upgrade(async (tx) => {
        await this.migrateLegacyUserMetadata(tx);
      });

    this.version(28)
      .stores({
        movies: 'id, tmdbId, title, *genreIds',
        genres: 'id, tmdbId, name',
        userMetadata: null,
        movieMetadata: 'id, tmdbId, isOwned, isWatched, filePath',
        unresolvedMovies: 'id, fileName, title, year',
        tvShows: 'id, tmdbId, name, *genreIds',
        tvMetadata: 'id, tmdbId, status, *watchedEpisodes, isOwned',
      })
      .upgrade(async (tx) => {
        await this.migrateLegacyUserMetadata(tx);
        await this.cleanupLegacyUserMetadataSyncState(tx);
      });

    this.version(29).stores({
      movies: 'id, tmdbId, title, *genreIds',
      genres: 'id, tmdbId, name',
      userMetadata: null,
      movieMetadata: 'id, tmdbId, isOwned, isWatched, filePath',
      unresolvedMovies: 'id, fileName, title, year',
      tvShows: 'id, tmdbId, name, *genreIds',
      tvMetadata: 'id, tmdbId, status, *watchedEpisodes, isOwned',
      watchLogs: 'id, tmdbId, watchedAt',
    });

    // Ensure dexie-cloud never keeps legacy 'userMetadata' in cloud.schema (server uses 'movieId' PK)
    if (this.cloud.schema) {
      delete this.cloud.schema['userMetadata'];
    }

    this.cloud.configure({
      databaseUrl: cloudConfig.dbUrl,
      requireAuth: false,
      customLoginGui: true,
    });
  }

  async migrateLegacyUserMetadata(tx: Transaction): Promise<void> {
    const hasLegacyStore = tx.idbtrans?.objectStoreNames?.contains('userMetadata') ?? false;
    if (!hasLegacyStore) {
      return;
    }
    const legacyRows = await tx.table('userMetadata').toArray();
    if (legacyRows.length > 0) {
      const migrated: UserMetadata[] = legacyRows.map(
        (row: UserMetadata & { movieId?: string | number }) => {
          const { movieId, id, ...rest } = row;
          return {
            ...rest,
            id: id || (movieId != null ? String(movieId) : uuidv4()),
          };
        }
      );
      await tx.table('movieMetadata').bulkPut(migrated);
    }
  }

  async cleanupLegacyUserMetadataSyncState(tx: Transaction): Promise<void> {
    const storeNames = tx.idbtrans?.objectStoreNames;
    if (!storeNames || storeNames.contains('$syncState')) {
      const syncStateTable = tx.table('$syncState');
      const persistedSchema = (await syncStateTable.get('schema')) as
        | Record<string, unknown>
        | undefined;
      if (persistedSchema && 'userMetadata' in persistedSchema) {
        delete persistedSchema['userMetadata'];
        await syncStateTable.put(persistedSchema, 'schema');
      }

      const persistedSyncState = (await syncStateTable.get('syncState')) as
        | {
            syncedTables?: string[];
            latestRevisions?: Record<string, number>;
            error?: string;
          }
        | undefined;
      if (persistedSyncState) {
        let modified = false;
        if (Array.isArray(persistedSyncState.syncedTables)) {
          const filtered = persistedSyncState.syncedTables.filter((t) => t !== 'userMetadata');
          if (filtered.length !== persistedSyncState.syncedTables.length) {
            persistedSyncState.syncedTables = filtered;
            modified = true;
          }
        }
        if (
          persistedSyncState.latestRevisions &&
          'userMetadata' in persistedSyncState.latestRevisions
        ) {
          delete persistedSyncState.latestRevisions['userMetadata'];
          modified = true;
        }
        if (persistedSyncState.error) {
          delete persistedSyncState.error;
          modified = true;
        }
        if (modified) {
          await syncStateTable.put(persistedSyncState, 'syncState');
        }
      }
    }

    if (!storeNames || storeNames.contains('$baseRevs')) {
      await tx.table('$baseRevs').where('tableName').equals('userMetadata').delete();
    }
  }
}
