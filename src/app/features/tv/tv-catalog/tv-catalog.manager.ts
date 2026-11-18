import { Injectable, inject, signal, computed } from '@angular/core';
import { TvService } from '@services/tv.service';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { ToastService } from '@services/toast.service';
import { MediaCardItem, toMediaCardFromTv } from '@models/media-card.model';
import { TvMetadata, TvWatchStatus } from '@models/entities/tv-metadata';

export type TvCatalogViewMode = 'grid' | 'row';

export interface TvCatalogCardData {
  card: MediaCardItem;
  meta: TvMetadata | undefined;
}

@Injectable()
export class TvCatalogManager {
  private readonly tvService = inject(TvService);
  private readonly tmdbApi = inject(TmdbApi);
  private readonly toast = inject(ToastService);

  // ============ ÉTAT LOCAL (SIGNALS) ============
  readonly searchTitle = signal<string>('');
  readonly viewMode = signal<TvCatalogViewMode>('grid');

  readonly isSearchActive = computed(() => this.searchTitle().trim().length >= 2);

  readonly popularPageIndex = computed(() => Math.max(0, this.tvService.currentPage() - 1));

  readonly popularTotalPages = computed(() => {
    const pages = this.tvService.popularTvResource.value()?.total_pages ?? 1;
    return Math.min(Math.max(1, pages), 500);
  });

  readonly popularTotalResults = computed(() => {
    const total = this.tvService.popularTvResource.value()?.total_results ?? 0;
    return Math.min(total, 500 * 20);
  });

  readonly pageList = computed(() =>
    Array.from({ length: this.popularTotalPages() }, (_, i) => i + 1)
  );

  readonly rawResults = computed(() => {
    if (this.isSearchActive()) {
      return this.tvService.searchTvResource.value() ?? [];
    }
    return this.tvService.popularTvResource.value()?.results ?? [];
  });

  readonly isLoading = computed(() =>
    this.isSearchActive()
      ? this.tvService.searchTvResource.isLoading()
      : this.tvService.popularTvResource.isLoading()
  );

  readonly hasError = computed(() =>
    this.isSearchActive()
      ? !!this.tvService.searchTvResource.error()
      : !!this.tvService.popularTvResource.error()
  );

  readonly items = computed<TvCatalogCardData[]>(() => {
    const genresMap = this.tvService.tvGenresMap();
    const metaMap = this.tvService.allTvMetadataMap();

    return this.rawResults().map((show) => {
      const meta = metaMap.get(show.id);
      const posterUrl = this.tmdbApi.getPosterUrl(
        show.poster_path,
        this.viewMode() === 'grid' ? 'w342' : 'w185'
      );
      const card = toMediaCardFromTv(
        { ...show, _tvStatus: meta?.status },
        genresMap,
        posterUrl,
        {
          isOwned: meta?.isOwned ?? false,
          isWatched: meta?.status === 'completed',
        }
      );
      return { card, meta };
    });
  });

  readonly vm = computed(() => ({
    query: this.searchTitle(),
    isSearchActive: this.isSearchActive(),
    isLoading: this.isLoading(),
    hasError: this.hasError(),
    viewMode: this.viewMode(),
    items: this.items(),
    totalCount: this.items().length,
    pageIndex: this.popularPageIndex(),
    pageSize: 20,
    totalPages: this.popularTotalPages(),
    totalResults: this.popularTotalResults(),
    pageList: this.pageList(),
  }));

  // ============ ACTIONS ============

  setQuery(query: string): void {
    this.searchTitle.set(query);
    const trimmed = query.trim();
    this.tvService.searchQuery.set(trimmed.length >= 2 ? trimmed : '');
  }

  clearSearch(): void {
    this.searchTitle.set('');
    this.tvService.searchQuery.set('');
  }

  setViewMode(mode: TvCatalogViewMode): void {
    this.viewMode.set(mode);
  }

  setPage(pageIndex: number): void {
    this.tvService.currentPage.set(pageIndex + 1);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  retry(): void {
    if (this.isSearchActive()) {
      this.tvService.searchTvResource.reload();
    } else {
      this.tvService.popularTvResource.reload();
    }
  }

  async toggleOwned(tmdbId: number, title: string): Promise<void> {
    const wasOwned = this.tvService.allTvMetadataMap().get(tmdbId)?.isOwned ?? false;
    await this.tvService.toggleOwned(tmdbId);
    this.toast.show(
      title,
      wasOwned ? 'Série retirée de votre rayon.' : 'Série ajoutée à votre rayon.',
      'REGISTRE SÉRIES'
    );
  }

  async trackInWatchlist(tmdbId: number, title: string): Promise<void> {
    const existing = this.tvService.allTvMetadataMap().get(tmdbId);
    const nextStatus: TvWatchStatus = existing?.status === 'watching' ? 'to_watch' : 'to_watch';
    await this.tvService.setStatus(tmdbId, nextStatus);
    this.toast.show(
      title,
      'Série ajoutée à votre liste de suivi.',
      'SUIVI SÉRIES'
    );
  }

  navigateToDetails(tvId: number): void {
    this.tvService.navigateToTv(tvId);
  }

  statusLabel(status: TvWatchStatus | undefined): string {
    switch (status) {
      case 'watching':
        return 'EN COURS';
      case 'completed':
        return 'TERMINÉE';
      case 'to_watch':
        return 'À VOIR';
      default:
        return '';
    }
  }
}
