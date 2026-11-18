import { Injectable, inject, signal, computed } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom, map, of } from 'rxjs';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { NavigationService } from '@services/navigation';
import { TvRepository } from '../repositories/tv.repository';
import { TvDetails } from '@models/tv';
import { TvShowEntity } from '@models/entities/tv-show.entity';
import { TvMetadata, TvWatchStatus } from '@models/entities/tv-metadata';

@Injectable({ providedIn: 'root' })
export class TvService {
  private readonly api = inject(TmdbApi);
  private readonly repo = inject(TvRepository);
  private readonly navigation = inject(NavigationService);

  // ============ SIGNALS D'ÉTAT ============

  readonly currentTvId = signal<number | null>(null);
  readonly currentSeasonNumber = signal<number>(1);
  readonly currentPage = signal<number>(1);
  readonly searchQuery = signal<string>('');

  // ============ RESOURCES GLOBALES ============

  readonly popularTvResource = rxResource({
    params: () => ({ page: this.currentPage() }),
    stream: ({ params }) => this.api.getTvPopular(params.page),
  });

  readonly searchTvResource = rxResource({
    params: () => ({ query: this.searchQuery() }),
    stream: ({ params }) => {
      if (!params.query.trim()) return of([]);
      return this.api.searchTv(params.query).pipe(map((r) => r.results));
    },
  });

  readonly tvGenresResource = rxResource({
    params: () => ({}),
    stream: () => this.api.getTvGenres(),
  });

  readonly tvGenresMap = computed(() => {
    const map = new Map<number, string>();
    const data = this.tvGenresResource.value();
    if (data?.genres) {
      data.genres.forEach((g) => map.set(g.id, g.name));
    }
    return map;
  });

  readonly allTvMetadataResource = rxResource({
    params: () => ({}),
    stream: () => this.repo.getAllTvMetadata$(),
  });

  readonly allTvMetadataMap = computed(() => {
    const map = new Map<number, TvMetadata>();
    (this.allTvMetadataResource.value() ?? []).forEach((m) => map.set(m.tmdbId, m));
    return map;
  });

  // ============ RESOURCES DE LA SÉRIE COURANTE ============

  readonly tvDetailsResource = rxResource({
    params: () => ({ id: this.currentTvId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.api.getTvDetails(params.id);
    },
  });

  readonly tvCreditsResource = rxResource({
    params: () => ({ id: this.currentTvId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.api.getTvCredits(params.id);
    },
  });

  readonly tvVideosResource = rxResource({
    params: () => ({ id: this.currentTvId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.api.getTvVideos(params.id).pipe(
        map((res) =>
          res.results.filter(
            (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
          )
        )
      );
    },
  });

  readonly tvRecommendationsResource = rxResource({
    params: () => ({ id: this.currentTvId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.api.getTvRecommendations(params.id).pipe(map((r) => r.results));
    },
  });

  readonly tvWatchProvidersResource = rxResource({
    params: () => ({ id: this.currentTvId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.api
        .getTvWatchProviders(params.id)
        .pipe(map((res) => res.results['BE'] || null));
    },
  });

  readonly tvSeasonResource = rxResource({
    params: () => ({
      id: this.currentTvId(),
      season: this.currentSeasonNumber(),
    }),
    stream: ({ params }) => {
      if (!params.id || params.season < 0) return of(null);
      return this.api.getTvSeasonDetails(params.id, params.season);
    },
  });

  readonly tvMetadataResource = rxResource({
    params: () => ({ id: this.currentTvId() }),
    stream: ({ params }) => {
      if (!params.id) return of(null);
      return this.repo.getTvMetadataByTmdbId$(params.id);
    },
  });

  // ============ LOGIQUE MÉTIER & PROGRESSION ============

  formatEpisodeKey(seasonNumber: number, episodeNumber: number): string {
    return `S${seasonNumber}E${episodeNumber}`;
  }

  isEpisodeWatched(
    meta: TvMetadata | null | undefined,
    seasonNumber: number,
    episodeNumber: number
  ): boolean {
    if (!meta?.watchedEpisodes) return false;
    return meta.watchedEpisodes.includes(this.formatEpisodeKey(seasonNumber, episodeNumber));
  }

  isSeasonWatched(
    meta: TvMetadata | null | undefined,
    seasonNumber: number,
    episodeNumbers: number[]
  ): boolean {
    if (!meta?.watchedEpisodes || episodeNumbers.length === 0) return false;
    return episodeNumbers.every((ep) =>
      meta.watchedEpisodes.includes(this.formatEpisodeKey(seasonNumber, ep))
    );
  }

  getSeasonProgress(
    meta: TvMetadata | null | undefined,
    seasonNumber: number,
    totalEpisodes: number
  ): { watched: number; total: number; percentage: number } {
    if (totalEpisodes <= 0) {
      return { watched: 0, total: 0, percentage: 0 };
    }
    const prefix = `S${seasonNumber}E`;
    const watched = (meta?.watchedEpisodes ?? []).filter((k) => k.startsWith(prefix)).length;
    const clampedWatched = Math.min(watched, totalEpisodes);
    return {
      watched: clampedWatched,
      total: totalEpisodes,
      percentage: Math.round((clampedWatched / totalEpisodes) * 100),
    };
  }

  computeStatusFromEpisodes(
    watchedEpisodes: string[],
    totalEpisodesInShow?: number
  ): TvWatchStatus {
    if (watchedEpisodes.length === 0) return 'to_watch';
    if (totalEpisodesInShow && totalEpisodesInShow > 0 && watchedEpisodes.length >= totalEpisodesInShow) {
      return 'completed';
    }
    return 'watching';
  }

  async toggleOwned(tmdbId: number): Promise<void> {
    await this.ensureTvShowExists(tmdbId);
    const meta = await this.repo.getTvMetadataByTmdbId(tmdbId);
    if (meta) {
      await this.repo.updateTvMetadata(tmdbId, { isOwned: !meta.isOwned });
    } else {
      await this.repo.upsertTvMetadata({
        tmdbId,
        isOwned: true,
        status: 'to_watch',
        watchedEpisodes: [],
        personalRating: null,
        addedAt: new Date(),
      });
    }
  }

  async setStatus(tmdbId: number, status: TvWatchStatus): Promise<void> {
    await this.ensureTvShowExists(tmdbId);
    const meta = await this.repo.getTvMetadataByTmdbId(tmdbId);
    if (meta) {
      await this.repo.updateTvMetadata(tmdbId, { status });
    } else {
      await this.repo.upsertTvMetadata({
        tmdbId,
        isOwned: false,
        status,
        watchedEpisodes: [],
        personalRating: null,
        addedAt: new Date(),
      });
    }
  }

  async setPersonalRating(tmdbId: number, personalRating: number | null): Promise<void> {
    await this.ensureTvShowExists(tmdbId);
    const meta = await this.repo.getTvMetadataByTmdbId(tmdbId);
    if (meta) {
      await this.repo.updateTvMetadata(tmdbId, { personalRating });
    } else {
      await this.repo.upsertTvMetadata({
        tmdbId,
        isOwned: false,
        status: 'to_watch',
        watchedEpisodes: [],
        personalRating,
        addedAt: new Date(),
      });
    }
  }

  async toggleEpisodeWatched(
    tmdbId: number,
    seasonNumber: number,
    episodeNumber: number,
    totalEpisodesInShow?: number
  ): Promise<void> {
    await this.ensureTvShowExists(tmdbId);
    const key = this.formatEpisodeKey(seasonNumber, episodeNumber);
    const meta = await this.repo.getTvMetadataByTmdbId(tmdbId);
    const current = meta?.watchedEpisodes ?? [];
    const nextEpisodes = current.includes(key)
      ? current.filter((k) => k !== key)
      : [...current, key];
    const nextStatus = this.computeStatusFromEpisodes(nextEpisodes, totalEpisodesInShow);

    if (meta) {
      await this.repo.updateTvMetadata(tmdbId, {
        watchedEpisodes: nextEpisodes,
        status: nextStatus,
      });
    } else {
      await this.repo.upsertTvMetadata({
        tmdbId,
        isOwned: false,
        status: nextStatus,
        watchedEpisodes: nextEpisodes,
        personalRating: null,
        addedAt: new Date(),
      });
    }
  }

  async markSeasonWatched(
    tmdbId: number,
    seasonNumber: number,
    episodeNumbers: number[],
    totalEpisodesInShow?: number
  ): Promise<void> {
    if (episodeNumbers.length === 0) return;
    await this.ensureTvShowExists(tmdbId);

    const meta = await this.repo.getTvMetadataByTmdbId(tmdbId);
    const current = meta?.watchedEpisodes ?? [];
    const seasonKeys = episodeNumbers.map((ep) => this.formatEpisodeKey(seasonNumber, ep));
    const allAlreadyWatched = seasonKeys.every((k) => current.includes(k));

    let nextEpisodes: string[];
    if (allAlreadyWatched) {
      const seasonSet = new Set(seasonKeys);
      nextEpisodes = current.filter((k) => !seasonSet.has(k));
    } else {
      nextEpisodes = [...new Set([...current, ...seasonKeys])];
    }

    const nextStatus = this.computeStatusFromEpisodes(nextEpisodes, totalEpisodesInShow);

    if (meta) {
      await this.repo.updateTvMetadata(tmdbId, {
        watchedEpisodes: nextEpisodes,
        status: nextStatus,
      });
    } else {
      await this.repo.upsertTvMetadata({
        tmdbId,
        isOwned: false,
        status: nextStatus,
        watchedEpisodes: nextEpisodes,
        personalRating: null,
        addedAt: new Date(),
      });
    }
  }

  async ensureTvShowExists(tmdbId: number): Promise<void> {
    const existing = await this.repo.getTvShowByTmdbId(tmdbId);
    if (existing) return;
    const details = await firstValueFrom(this.api.getTvDetails(tmdbId));
    if (!details) return;
    await this.repo.upsertTvShow(this.mapDetailsToEntity(details));
    if (details.genres?.length) {
      await this.repo.upsertGenres(details.genres);
    }
  }

  // ============ NAVIGATION ============

  navigateToTv(tvId: number): void {
    this.navigation.navigateToTv(tvId);
  }

  // ============ HELPERS PRIVÉS ============

  private mapDetailsToEntity(details: TvDetails): Omit<TvShowEntity, 'id'> {
    return {
      tmdbId: details.id,
      name: details.name,
      poster_path: details.poster_path,
      first_air_date: details.first_air_date ?? '',
      overview: details.overview ?? '',
      votes: details.vote_average ?? 0,
      genreIds: (details.genres ?? []).map((g) => g.id),
      numberOfSeasons: details.number_of_seasons,
      numberOfEpisodes: details.number_of_episodes,
    };
  }
}
