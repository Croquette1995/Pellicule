import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { Films } from './films';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { AppDb } from '@services/database-service';
import { MovieRepository } from '../../repositories/movie.repository';

describe('Films', () => {
  let component: Films;
  let fixture: ComponentFixture<Films>;

  beforeEach(async () => {
    const mockTmdbApi = {
      getMoviePopular: vi.fn().mockReturnValue(of({ results: [] })),
      getMovieNowPlaying: vi.fn().mockReturnValue(of({ results: [] })),
      getGenres: vi.fn().mockReturnValue(of({ genres: [] })),
      getMovieCredits: vi.fn().mockReturnValue(of({ cast: [], crew: [] })),
      searchMovies: vi.fn().mockReturnValue(of({ results: [] })),
      getPosterUrl: vi.fn().mockReturnValue(null),
    };

    const mockAppDb = {
      userMetadata: {
        filter: vi.fn().mockReturnValue({
          toArray: vi.fn().mockResolvedValue([]),
        }),
      },
    };

    const mockMovieRepository = {
      getMetadataByTmdbId$: vi.fn().mockReturnValue(of(undefined)),
    };

    await TestBed.configureTestingModule({
      imports: [Films],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: TmdbApi, useValue: mockTmdbApi },
        { provide: AppDb, useValue: mockAppDb },
        { provide: MovieRepository, useValue: mockMovieRepository },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Films);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
