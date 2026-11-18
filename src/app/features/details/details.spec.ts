import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { DetailsComponent } from './details';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieRepository } from '../../repositories/movie.repository';
import { WatchLogRepository } from '../../repositories/watch-log.repository';
import { MovieService } from '@services/movie';

describe('DetailsComponent', () => {
  let component: DetailsComponent;
  let fixture: ComponentFixture<DetailsComponent>;

  beforeEach(async () => {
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
      getPosterUrl: vi.fn().mockReturnValue(null),
      getBackdropUrl: vi.fn().mockReturnValue(null),
      getProfileUrl: vi.fn().mockReturnValue(null),
      getImageUrl: vi.fn().mockReturnValue(null),
      getSafeVideoUrl: vi.fn().mockReturnValue(''),
    };

    const mockMovieRepository = {
      getMetadataByTmdbId$: vi.fn().mockReturnValue(of(undefined)),
      getMetadataByTmdbId: vi.fn().mockResolvedValue(undefined),
      getMovieByTmdbId: vi.fn().mockResolvedValue(undefined),
    };

    const mockWatchLogRepository = {
      getLogsByTmdbId$: vi.fn().mockReturnValue(of([])),
      getLogsByTmdbId: vi.fn().mockResolvedValue([]),
      getLogById: vi.fn().mockResolvedValue(undefined),
      addLog: vi.fn(),
      updateLog: vi.fn(),
      deleteLog: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [DetailsComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: TmdbApi, useValue: mockTmdbApi },
        { provide: MovieRepository, useValue: mockMovieRepository },
        { provide: WatchLogRepository, useValue: mockWatchLogRepository },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DetailsComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('id', '123');
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call movieService.setPersonalRating on rating change and clear', async () => {
    const movieService = TestBed.inject(MovieService);
    const spy = vi.spyOn(movieService, 'setPersonalRating').mockResolvedValue(undefined);

    await component.onRatingChange(8);
    expect(spy).toHaveBeenCalledWith(123, 8);

    await component.onRatingChange(null);
    expect(spy).toHaveBeenCalledWith(123, null);
  });
});
