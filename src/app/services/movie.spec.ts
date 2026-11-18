import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { MovieService } from './movie';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { TmdbConfigService } from '@services/api/tmdb-config.service';
import { MovieRepository } from '../repositories/movie.repository';
import { WatchLogRepository } from '../repositories/watch-log.repository';
import { ToastService } from '@services/toast.service';
import { MovieDetails } from '@models/movie';
import { UserMetadata } from '@models/entities/user-metadata';
import { WatchLogEntity } from '@models/entities/watch-log.entity';

describe('MovieService', () => {
  let service: MovieService;
  let mockTmdbApi: {
    getMoviePopular: ReturnType<typeof vi.fn>;
    getMovieNowPlaying: ReturnType<typeof vi.fn>;
    getGenres: ReturnType<typeof vi.fn>;
    getMovieCredits: ReturnType<typeof vi.fn>;
    searchMovies: ReturnType<typeof vi.fn>;
    getMovieDetails: ReturnType<typeof vi.fn>;
    getMovieVideos: ReturnType<typeof vi.fn>;
    getMovieRecommendations: ReturnType<typeof vi.fn>;
    getMovieWatchProviders: ReturnType<typeof vi.fn>;
    getPersonDetails: ReturnType<typeof vi.fn>;
    getPosterUrl: ReturnType<typeof vi.fn>;
  };
  let mockMovieRepository: {
    getMetadataByTmdbId$: ReturnType<typeof vi.fn>;
    getMetadataByTmdbId: ReturnType<typeof vi.fn>;
    getMovieByTmdbId: ReturnType<typeof vi.fn>;
    getAllMovies: ReturnType<typeof vi.fn>;
    upsertMovie: ReturnType<typeof vi.fn>;
    updateMovie: ReturnType<typeof vi.fn>;
    upsertMetadata: ReturnType<typeof vi.fn>;
    updateMetadata: ReturnType<typeof vi.fn>;
    upsertGenres: ReturnType<typeof vi.fn>;
  };
  let isTmdbConfiguredSig: ReturnType<typeof signal<boolean>>;
  let mockWatchLogRepository: {
    getLogsByTmdbId$: ReturnType<typeof vi.fn>;
    getLogsByTmdbId: ReturnType<typeof vi.fn>;
    getLogById: ReturnType<typeof vi.fn>;
    addLog: ReturnType<typeof vi.fn>;
    updateLog: ReturnType<typeof vi.fn>;
    deleteLog: ReturnType<typeof vi.fn>;
  };

  const sampleDetails: MovieDetails = {
    adult: false,
    backdrop_path: null,
    belongs_to_collection: null,
    budget: 0,
    genre_ids: [18],
    genres: [{ id: 18, name: 'Drame' }],
    homepage: null,
    id: 550,
    imdb_id: null,
    original_language: 'en',
    original_title: 'Fight Club',
    overview: 'Synopsis',
    popularity: 10,
    poster_path: '/poster.jpg',
    production_companies: [],
    production_countries: [],
    release_date: '1999-10-15',
    revenue: 0,
    runtime: 139,
    spoken_languages: [],
    status: 'Released',
    tagline: null,
    title: 'Fight Club',
    video: false,
    vote_average: 8.4,
    vote_count: 1000,
  };

  beforeEach(() => {
    mockTmdbApi = {
      getMoviePopular: vi.fn().mockReturnValue(of({ results: [] })),
      getMovieNowPlaying: vi.fn().mockReturnValue(of({ results: [] })),
      getGenres: vi.fn().mockReturnValue(of({ genres: [] })),
      getMovieCredits: vi.fn().mockReturnValue(of({ cast: [], crew: [] })),
      searchMovies: vi.fn().mockReturnValue(of({ results: [] })),
      getMovieDetails: vi.fn().mockReturnValue(of(sampleDetails)),
      getMovieVideos: vi.fn().mockReturnValue(of({ results: [] })),
      getMovieRecommendations: vi.fn().mockReturnValue(of({ results: [] })),
      getMovieWatchProviders: vi.fn().mockReturnValue(of({ results: {} })),
      getPersonDetails: vi.fn().mockReturnValue(of({})),
      getPosterUrl: vi.fn().mockReturnValue(null),
    };

    isTmdbConfiguredSig = signal(true);

    mockMovieRepository = {
      getMetadataByTmdbId$: vi.fn().mockReturnValue(of(undefined)),
      getMetadataByTmdbId: vi.fn().mockResolvedValue(undefined),
      getMovieByTmdbId: vi.fn().mockResolvedValue(undefined),
      getAllMovies: vi.fn().mockResolvedValue([]),
      upsertMovie: vi.fn().mockResolvedValue(undefined),
      updateMovie: vi.fn().mockResolvedValue(undefined),
      upsertMetadata: vi.fn().mockResolvedValue(undefined),
      updateMetadata: vi.fn().mockResolvedValue(undefined),
      upsertGenres: vi.fn().mockResolvedValue(undefined),
    };

    mockWatchLogRepository = {
      getLogsByTmdbId$: vi.fn().mockReturnValue(of([])),
      getLogsByTmdbId: vi.fn().mockResolvedValue([]),
      getLogById: vi.fn().mockResolvedValue(undefined),
      addLog: vi.fn().mockImplementation(async (data) => ({
        ...data,
        id: 'log-uuid-1',
        createdAt: new Date('2026-11-18T12:00:00Z'),
      })),
      updateLog: vi.fn().mockResolvedValue(undefined),
      deleteLog: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: TmdbApi, useValue: mockTmdbApi },
        { provide: TmdbConfigService, useValue: { isConfigured: isTmdbConfiguredSig } },
        { provide: MovieRepository, useValue: mockMovieRepository },
        { provide: WatchLogRepository, useValue: mockWatchLogRepository },
      ],
    });
    service = TestBed.inject(MovieService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('toggleWatched', () => {
    it('should create metadata with isWatched: true and isOwned: false when movie has no metadata', async () => {
      mockMovieRepository.getMovieByTmdbId.mockResolvedValue(undefined);
      mockMovieRepository.getMetadataByTmdbId.mockResolvedValue(undefined);

      await service.toggleWatched(550);

      expect(mockTmdbApi.getMovieDetails).toHaveBeenCalledWith(550);
      expect(mockMovieRepository.upsertMovie).toHaveBeenCalledWith(
        expect.objectContaining({
          tmdbId: 550,
          title: 'Fight Club',
          genreIds: [18],
          runtime: 139,
          originalLanguage: 'en',
        })
      );
      expect(mockMovieRepository.upsertMetadata).toHaveBeenCalledWith({
        tmdbId: 550,
        isOwned: false,
        isWatched: true,
        personalRating: null,
        addedAt: expect.any(Date),
      });
      expect(mockMovieRepository.updateMetadata).not.toHaveBeenCalled();
    });

    it('should toggle isWatched to false when movie is already watched', async () => {
      const existingMeta: UserMetadata = {
        id: 'meta-1',
        tmdbId: 550,
        isOwned: false,
        isWatched: true,
        personalRating: null,
        addedAt: new Date(),
      };
      mockMovieRepository.getMovieByTmdbId.mockResolvedValue({ id: 'm1', tmdbId: 550 });
      mockMovieRepository.getMetadataByTmdbId.mockResolvedValue(existingMeta);

      await service.toggleWatched(550);

      expect(mockMovieRepository.updateMetadata).toHaveBeenCalledWith(550, { isWatched: false });
      expect(mockMovieRepository.upsertMetadata).not.toHaveBeenCalled();
    });

    it('should toggle isWatched to true when existing metadata has isWatched: false', async () => {
      const existingMeta: UserMetadata = {
        id: 'meta-1',
        tmdbId: 550,
        isOwned: true,
        isWatched: false,
        personalRating: null,
        addedAt: new Date(),
      };
      mockMovieRepository.getMovieByTmdbId.mockResolvedValue({ id: 'm1', tmdbId: 550 });
      mockMovieRepository.getMetadataByTmdbId.mockResolvedValue(existingMeta);

      await service.toggleWatched(550);

      expect(mockMovieRepository.updateMetadata).toHaveBeenCalledWith(550, { isWatched: true });
      expect(mockMovieRepository.upsertMetadata).not.toHaveBeenCalled();
    });
  });

  describe('toggleOwned', () => {
    it('should create metadata with isOwned: true and isWatched: false when movie has no metadata', async () => {
      mockMovieRepository.getMovieByTmdbId.mockResolvedValue({ id: 'm1', tmdbId: 550 });
      mockMovieRepository.getMetadataByTmdbId.mockResolvedValue(undefined);

      await service.toggleOwned(550);

      expect(mockMovieRepository.upsertMetadata).toHaveBeenCalledWith({
        tmdbId: 550,
        isOwned: true,
        isWatched: false,
        personalRating: null,
        addedAt: expect.any(Date),
      });
      expect(mockMovieRepository.updateMetadata).not.toHaveBeenCalled();
    });
  });

  describe('setPersonalRating', () => {
    it('should ensure movie exists, create metadata with rating, and display toast when no metadata exists', async () => {
      const toast = TestBed.inject(ToastService);
      const toastSpy = vi.spyOn(toast, 'show');
      mockMovieRepository.getMovieByTmdbId.mockResolvedValue(undefined);
      mockMovieRepository.getMetadataByTmdbId.mockResolvedValue(undefined);

      await service.setPersonalRating(550, 8);

      expect(mockTmdbApi.getMovieDetails).toHaveBeenCalledWith(550);
      expect(mockMovieRepository.upsertMovie).toHaveBeenCalled();
      expect(mockMovieRepository.upsertMetadata).toHaveBeenCalledWith({
        tmdbId: 550,
        isOwned: false,
        isWatched: false,
        personalRating: 8,
        addedAt: expect.any(Date),
      });
      expect(mockMovieRepository.updateMetadata).not.toHaveBeenCalled();
      expect(toastSpy).toHaveBeenCalledWith('Note enregistrée', '8 / 10', 'ÉVALUATION');
    });

    it('should update personalRating on existing metadata', async () => {
      const toast = TestBed.inject(ToastService);
      const toastSpy = vi.spyOn(toast, 'show');
      const existingMeta: UserMetadata = {
        id: 'meta-1',
        tmdbId: 550,
        isOwned: true,
        isWatched: true,
        personalRating: 6,
        addedAt: new Date(),
      };
      mockMovieRepository.getMovieByTmdbId.mockResolvedValue({ id: 'm1', tmdbId: 550 });
      mockMovieRepository.getMetadataByTmdbId.mockResolvedValue(existingMeta);

      await service.setPersonalRating(550, 10);

      expect(mockMovieRepository.updateMetadata).toHaveBeenCalledWith(550, {
        personalRating: 10,
      });
      expect(mockMovieRepository.upsertMetadata).not.toHaveBeenCalled();
      expect(toastSpy).toHaveBeenCalledWith('Note enregistrée', '10 / 10', 'ÉVALUATION');
    });

    it('should clear personalRating when rating is null and display confirmation toast', async () => {
      const toast = TestBed.inject(ToastService);
      const toastSpy = vi.spyOn(toast, 'show');
      const existingMeta: UserMetadata = {
        id: 'meta-1',
        tmdbId: 550,
        isOwned: true,
        isWatched: true,
        personalRating: 8,
        addedAt: new Date(),
      };
      mockMovieRepository.getMovieByTmdbId.mockResolvedValue({ id: 'm1', tmdbId: 550 });
      mockMovieRepository.getMetadataByTmdbId.mockResolvedValue(existingMeta);

      await service.setPersonalRating(550, null);

      expect(mockMovieRepository.updateMetadata).toHaveBeenCalledWith(550, {
        personalRating: null,
      });
      expect(toastSpy).toHaveBeenCalledWith(
        'Note effacée',
        'La note personnelle a été retirée.',
        'ÉVALUATION'
      );
    });
  });

  describe('watchLogs', () => {
    it('should create metadata with isWatched: true and sync rating when adding a watch log without existing metadata', async () => {
      mockMovieRepository.getMovieByTmdbId.mockResolvedValue(undefined);
      mockMovieRepository.getMetadataByTmdbId.mockResolvedValue(undefined);

      const created = await service.addWatchLog({
        tmdbId: 550,
        watchedAt: '2026-11-18',
        rating: 9,
        review: 'Projection mémorable.',
        favoriteQuote: 'La première règle...',
        context: 'cinema',
        isRewatch: false,
      });

      expect(created.id).toBe('log-uuid-1');
      expect(mockTmdbApi.getMovieDetails).toHaveBeenCalledWith(550);
      expect(mockMovieRepository.upsertMovie).toHaveBeenCalled();
      expect(mockWatchLogRepository.addLog).toHaveBeenCalledWith(
        expect.objectContaining({ tmdbId: 550, watchedAt: '2026-11-18', rating: 9 })
      );
      expect(mockMovieRepository.upsertMetadata).toHaveBeenCalledWith({
        tmdbId: 550,
        isOwned: false,
        isWatched: true,
        personalRating: 9,
        addedAt: expect.any(Date),
      });
    });

    it('should set isWatched: true on existing metadata without overwriting personalRating when log rating is null', async () => {
      const existingMeta: UserMetadata = {
        id: 'meta-1',
        tmdbId: 550,
        isOwned: true,
        isWatched: false,
        personalRating: 8,
        addedAt: new Date(),
      };
      mockMovieRepository.getMovieByTmdbId.mockResolvedValue({ id: 'm1', tmdbId: 550 });
      mockMovieRepository.getMetadataByTmdbId.mockResolvedValue(existingMeta);

      await service.addWatchLog({
        tmdbId: 550,
        watchedAt: '2026-11-18',
        rating: null,
        review: '',
        context: 'home',
        isRewatch: true,
      });

      expect(mockMovieRepository.updateMetadata).toHaveBeenCalledWith(550, {
        isWatched: true,
      });
    });

    it('should reset UserMetadata.isWatched to false when deleting the last watch log of a movie', async () => {
      const log: WatchLogEntity = {
        id: 'log-1',
        tmdbId: 550,
        watchedAt: '2026-11-18',
        rating: 8,
        review: 'Bien',
        isRewatch: false,
        createdAt: new Date(),
      };
      const existingMeta: UserMetadata = {
        id: 'meta-1',
        tmdbId: 550,
        isOwned: true,
        isWatched: true,
        personalRating: 8,
        addedAt: new Date(),
      };
      mockWatchLogRepository.getLogById.mockResolvedValue(log);
      mockWatchLogRepository.getLogsByTmdbId.mockResolvedValue([]);
      mockMovieRepository.getMetadataByTmdbId.mockResolvedValue(existingMeta);

      await service.deleteWatchLog('log-1');

      expect(mockWatchLogRepository.deleteLog).toHaveBeenCalledWith('log-1');
      expect(mockMovieRepository.updateMetadata).toHaveBeenCalledWith(550, {
        isWatched: false,
      });
    });

    it('should keep UserMetadata.isWatched as true when other watch logs remain after deletion', async () => {
      const log: WatchLogEntity = {
        id: 'log-1',
        tmdbId: 550,
        watchedAt: '2026-11-18',
        rating: 8,
        review: 'Bien',
        isRewatch: true,
        createdAt: new Date(),
      };
      mockWatchLogRepository.getLogById.mockResolvedValue(log);
      mockWatchLogRepository.getLogsByTmdbId.mockResolvedValue([
        { ...log, id: 'log-2', watchedAt: '2026-10-01', isRewatch: false },
      ]);

      await service.deleteWatchLog('log-1');

      expect(mockWatchLogRepository.deleteLog).toHaveBeenCalledWith('log-1');
      expect(mockMovieRepository.updateMetadata).not.toHaveBeenCalled();
    });
  });

  describe('backfillMissingMovieMetadata', () => {
    it('should backfill runtime and originalLanguage for movies missing them when TMDB is configured', async () => {
      mockMovieRepository.getAllMovies.mockResolvedValue([
        {
          id: 'm1',
          tmdbId: 550,
          title: 'Fight Club',
          poster_path: null,
          release_date: '1999-10-15',
          overview: '',
          votes: 8.4,
          genreIds: [18],
        },
        {
          id: 'm2',
          tmdbId: 62,
          title: '2001',
          poster_path: null,
          release_date: '1968-04-02',
          overview: '',
          votes: 8.1,
          genreIds: [878],
          runtime: 149,
          originalLanguage: 'en',
        },
      ]);

      const updated = await service.backfillMissingMovieMetadata(10);

      expect(updated).toBe(1);
      expect(mockTmdbApi.getMovieDetails).toHaveBeenCalledTimes(1);
      expect(mockTmdbApi.getMovieDetails).toHaveBeenCalledWith(550);
      expect(mockMovieRepository.updateMovie).toHaveBeenCalledWith(550, {
        runtime: 139,
        originalLanguage: 'en',
      });
    });

    it('should skip backfill when TMDB is not configured', async () => {
      isTmdbConfiguredSig.set(false);

      const updated = await service.backfillMissingMovieMetadata(10);

      expect(updated).toBe(0);
      expect(mockMovieRepository.getAllMovies).not.toHaveBeenCalled();
    });
  });
});
