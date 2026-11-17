import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { MovieService } from './movie';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieRepository } from '../repositories/movie.repository';

describe('MovieService', () => {
  let service: MovieService;

  beforeEach(() => {
    const mockTmdbApi = {
      getMoviePopular: vi.fn().mockReturnValue(of({ results: [] })),
      getMovieNowPlaying: vi.fn().mockReturnValue(of({ results: [] })),
      getGenres: vi.fn().mockReturnValue(of({ genres: [] })),
      getMovieCredits: vi.fn().mockReturnValue(of({ cast: [], crew: [] })),
      searchMovies: vi.fn().mockReturnValue(of({ results: [] })),
      getMovieDetails: vi.fn().mockReturnValue(of(null)),
      getMovieVideos: vi.fn().mockReturnValue(of({ results: [] })),
      getMovieRecommendations: vi.fn().mockReturnValue(of({ results: [] })),
      getMovieWatchProviders: vi.fn().mockReturnValue(of({ results: {} })),
      getPersonDetails: vi.fn().mockReturnValue(of({})),
      getPosterUrl: vi.fn().mockReturnValue(null),
    };

    const mockMovieRepository = {
      getMetadataByTmdbId$: vi.fn().mockReturnValue(of(undefined)),
      getMetadataByTmdbId: vi.fn().mockResolvedValue(undefined),
      getMovieByTmdbId: vi.fn().mockResolvedValue(undefined),
      upsertMovie: vi.fn().mockResolvedValue(undefined),
      upsertMetadata: vi.fn().mockResolvedValue(undefined),
      updateMetadata: vi.fn().mockResolvedValue(undefined),
      upsertGenres: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: TmdbApi, useValue: mockTmdbApi },
        { provide: MovieRepository, useValue: mockMovieRepository },
      ],
    });
    service = TestBed.inject(MovieService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
