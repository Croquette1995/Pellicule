import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { TvService } from './tv.service';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { TvRepository } from '../repositories/tv.repository';
import { TvMetadata } from '@models/entities/tv-metadata';
import { TvShowEntity } from '@models/entities/tv-show.entity';

describe('TvService', () => {
  let service: TvService;
  let storedShow: TvShowEntity | undefined;
  let storedMeta: TvMetadata | undefined;
  let mockRepo: {
    getAllTvMetadata$: ReturnType<typeof vi.fn>;
    getTvMetadataByTmdbId$: ReturnType<typeof vi.fn>;
    getTvMetadataByTmdbId: ReturnType<typeof vi.fn>;
    getTvShowByTmdbId: ReturnType<typeof vi.fn>;
    upsertTvShow: ReturnType<typeof vi.fn>;
    upsertTvMetadata: ReturnType<typeof vi.fn>;
    updateTvMetadata: ReturnType<typeof vi.fn>;
    upsertGenres: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    storedShow = undefined;
    storedMeta = undefined;

    const mockTmdbApi = {
      getTvPopular: vi.fn().mockReturnValue(of({ page: 1, results: [], total_pages: 1, total_results: 0 })),
      getTvGenres: vi.fn().mockReturnValue(of({ genres: [] })),
      searchTv: vi.fn().mockReturnValue(of({ page: 1, results: [], total_pages: 1, total_results: 0 })),
      getTvDetails: vi.fn().mockReturnValue(
        of({
          id: 100,
          name: 'Severance',
          poster_path: '/sev.jpg',
          backdrop_path: null,
          first_air_date: '2022-02-18',
          overview: 'Lumon Industries',
          vote_average: 8.4,
          vote_count: 1500,
          genre_ids: [18, 9648],
          genres: [{ id: 18, name: 'Drame' }],
          origin_country: ['US'],
          original_language: 'en',
          original_name: 'Severance',
          popularity: 100,
          created_by: [],
          episode_run_time: [50],
          homepage: null,
          in_production: true,
          languages: ['en'],
          last_air_date: null,
          last_episode_to_air: null,
          next_episode_to_air: null,
          networks: [],
          number_of_episodes: 3,
          number_of_seasons: 1,
          production_companies: [],
          production_countries: [],
          seasons: [],
          spoken_languages: [],
          status: 'Returning Series',
          tagline: null,
          type: 'Scripted',
        })
      ),
      getTvCredits: vi.fn().mockReturnValue(of({ id: 100, cast: [], crew: [] })),
      getTvVideos: vi.fn().mockReturnValue(of({ id: 100, results: [] })),
      getTvRecommendations: vi.fn().mockReturnValue(of({ page: 1, results: [], total_pages: 1, total_results: 0 })),
      getTvWatchProviders: vi.fn().mockReturnValue(of({ id: 100, results: {} })),
      getTvSeasonDetails: vi.fn().mockReturnValue(of({ id: 1, name: 'Saison 1', season_number: 1, episodes: [] })),
    };

    mockRepo = {
      getAllTvMetadata$: vi.fn().mockReturnValue(of([])),
      getTvMetadataByTmdbId$: vi.fn().mockReturnValue(of(undefined)),
      getTvMetadataByTmdbId: vi.fn().mockImplementation(async () => storedMeta),
      getTvShowByTmdbId: vi.fn().mockImplementation(async () => storedShow),
      upsertTvShow: vi.fn().mockImplementation(async (data) => {
        storedShow = { ...data, id: 'tv-1' };
      }),
      upsertTvMetadata: vi.fn().mockImplementation(async (data) => {
        storedMeta = { ...data, id: 'meta-1' };
      }),
      updateTvMetadata: vi.fn().mockImplementation(async (_tmdbId, changes) => {
        if (storedMeta) {
          storedMeta = { ...storedMeta, ...changes };
        }
      }),
      upsertGenres: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: TmdbApi, useValue: mockTmdbApi },
        { provide: TvRepository, useValue: mockRepo },
      ],
    });

    service = TestBed.inject(TvService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should format episode keys as S{season}E{episode}', () => {
    expect(service.formatEpisodeKey(1, 1)).toBe('S1E1');
    expect(service.formatEpisodeKey(2, 14)).toBe('S2E14');
  });

  it('should toggle episode watched and transition status automatically', async () => {
    await service.toggleEpisodeWatched(100, 1, 1, 3);
    expect(storedMeta?.watchedEpisodes).toEqual(['S1E1']);
    expect(storedMeta?.status).toBe('watching');

    await service.toggleEpisodeWatched(100, 1, 2, 3);
    await service.toggleEpisodeWatched(100, 1, 3, 3);
    expect(storedMeta?.watchedEpisodes).toEqual(['S1E1', 'S1E2', 'S1E3']);
    expect(storedMeta?.status).toBe('completed');

    // Unchecking one episode reverts completed -> watching
    await service.toggleEpisodeWatched(100, 1, 2, 3);
    expect(storedMeta?.watchedEpisodes).toEqual(['S1E1', 'S1E3']);
    expect(storedMeta?.status).toBe('watching');

    // Unchecking remaining episodes reverts watching -> to_watch
    await service.toggleEpisodeWatched(100, 1, 1, 3);
    await service.toggleEpisodeWatched(100, 1, 3, 3);
    expect(storedMeta?.watchedEpisodes).toEqual([]);
    expect(storedMeta?.status).toBe('to_watch');
  });

  it('should mark and unmark an entire season while preserving other seasons', async () => {
    storedShow = {
      id: 'tv-1',
      tmdbId: 100,
      name: 'Severance',
      poster_path: null,
      first_air_date: '2022-02-18',
      overview: '',
      votes: 8.4,
      genreIds: [18],
    };
    storedMeta = {
      id: 'meta-1',
      tmdbId: 100,
      isOwned: false,
      status: 'watching',
      watchedEpisodes: ['S1E1', 'S2E1'],
      personalRating: null,
      addedAt: new Date(),
    };

    // Mark all of Season 1 (episodes 1..3)
    await service.markSeasonWatched(100, 1, [1, 2, 3], 6);
    expect(storedMeta.watchedEpisodes).toEqual(['S1E1', 'S2E1', 'S1E2', 'S1E3']);
    expect(storedMeta.status).toBe('watching');

    // Calling again when all season 1 episodes are watched unchecks season 1 only
    await service.markSeasonWatched(100, 1, [1, 2, 3], 6);
    expect(storedMeta.watchedEpisodes).toEqual(['S2E1']);
    expect(storedMeta.status).toBe('watching');
  });

  it('should compute season progress accurately', () => {
    const meta: TvMetadata = {
      id: 'm1',
      tmdbId: 100,
      isOwned: false,
      status: 'watching',
      watchedEpisodes: ['S1E1', 'S1E3', 'S2E1'],
      personalRating: null,
      addedAt: new Date(),
    };

    expect(service.getSeasonProgress(meta, 1, 4)).toEqual({
      watched: 2,
      total: 4,
      percentage: 50,
    });
    expect(service.isEpisodeWatched(meta, 1, 1)).toBe(true);
    expect(service.isEpisodeWatched(meta, 1, 2)).toBe(false);
    expect(service.isSeasonWatched(meta, 1, [1, 3])).toBe(true);
    expect(service.isSeasonWatched(meta, 1, [1, 2, 3])).toBe(false);
  });

  it('should toggle owned and save personal rating', async () => {
    await service.toggleOwned(100);
    expect(storedMeta?.isOwned).toBe(true);
    expect(storedMeta?.status).toBe('to_watch');

    await service.setPersonalRating(100, 8);
    expect(storedMeta?.personalRating).toBe(8);

    await service.setPersonalRating(100, null);
    expect(storedMeta?.personalRating).toBeNull();

    await service.setStatus(100, 'completed');
    expect(storedMeta?.status).toBe('completed');
  });
});
