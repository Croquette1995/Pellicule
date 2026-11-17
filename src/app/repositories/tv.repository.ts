import { Injectable, inject } from '@angular/core';
import { liveQuery } from 'dexie';
import { from, Observable } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';
import { AppDb } from '@services/database-service';
import { TvShowEntity } from '@models/entities/tv-show.entity';
import { TvMetadata } from '@models/entities/tv-metadata';
import { Genre } from '@models/common';

@Injectable({ providedIn: 'root' })
export class TvRepository {
  private readonly db = inject(AppDb);

  // ============ TV SHOWS ============

  getAllTvShows$(): Observable<TvShowEntity[]> {
    return from(liveQuery(() => this.db.tvShows.toArray()));
  }

  async getTvShowByTmdbId(tmdbId: number): Promise<TvShowEntity | undefined> {
    return this.db.tvShows.where('tmdbId').equals(tmdbId).first();
  }

  async upsertTvShow(data: Omit<TvShowEntity, 'id'>): Promise<void> {
    const existing = await this.getTvShowByTmdbId(data.tmdbId);
    if (existing?.id) {
      await this.db.tvShows.update(existing.id, data);
    } else {
      await this.db.tvShows.add({ ...data, id: uuidv4() });
    }
  }

  // ============ TV METADATA ============

  getAllTvMetadata$(): Observable<TvMetadata[]> {
    return from(liveQuery(() => this.db.tvMetadata.toArray()));
  }

  getTvMetadataByTmdbId$(tmdbId: number): Observable<TvMetadata | undefined> {
    return from(
      liveQuery(() => this.db.tvMetadata.where('tmdbId').equals(tmdbId).first())
    );
  }

  async getTvMetadataByTmdbId(tmdbId: number): Promise<TvMetadata | undefined> {
    return this.db.tvMetadata.where('tmdbId').equals(tmdbId).first();
  }

  getOwnedTvTmdbIds$(): Observable<Set<number>> {
    return from(
      liveQuery(() =>
        this.db.tvMetadata
          .filter((m) => m.isOwned)
          .toArray()
          .then((metas) => new Set(metas.map((m) => m.tmdbId)))
      )
    );
  }

  async upsertTvMetadata(data: Omit<TvMetadata, 'id'>): Promise<void> {
    const existing = await this.getTvMetadataByTmdbId(data.tmdbId);
    if (existing?.id) {
      await this.db.tvMetadata.update(existing.id, data);
    } else {
      await this.db.tvMetadata.add({ ...data, id: uuidv4() });
    }
  }

  async updateTvMetadata(tmdbId: number, changes: Partial<TvMetadata>): Promise<void> {
    const existing = await this.getTvMetadataByTmdbId(tmdbId);
    if (existing?.id) {
      await this.db.tvMetadata.update(existing.id, changes);
    }
  }

  // ============ GENRES ============

  async upsertGenres(genres: Genre[]): Promise<void> {
    await this.db.genres.bulkPut(
      genres.map((g) => ({
        id: String(g.id),
        tmdbId: g.id,
        name: g.name,
      }))
    );
  }
}
