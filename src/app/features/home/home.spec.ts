import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { HomeComponent } from './home';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { AuthService } from '@services/authService';
import { DemoService } from '@services/demo.service';
import { MovieRepository } from '../../repositories/movie.repository';
import { TvRepository } from '../../repositories/tv.repository';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;
  let mockDemoService: {
    isDemoActive: ReturnType<typeof signal<boolean>>;
    isBusy: ReturnType<typeof signal<boolean>>;
    activateDemo: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockDemoService = {
      isDemoActive: signal(false),
      isBusy: signal(false),
      activateDemo: vi.fn(),
    };
    const mockTmdbApi = {
      getMoviePopular: vi.fn().mockReturnValue(of({ results: [] })),
      getMovieNowPlaying: vi.fn().mockReturnValue(of({ results: [] })),
      getGenres: vi.fn().mockReturnValue(of({ genres: [] })),
      getMovieCredits: vi.fn().mockReturnValue(of({ cast: [], crew: [] })),
      searchMovies: vi.fn().mockReturnValue(of({ results: [] })),
      searchPeople: vi.fn().mockReturnValue(of({ results: [] })),
      getTvPopular: vi.fn().mockReturnValue(of({ page: 1, results: [], total_pages: 1, total_results: 0 })),
      getTvGenres: vi.fn().mockReturnValue(of({ genres: [] })),
      searchTv: vi.fn().mockReturnValue(of({ page: 1, results: [], total_pages: 1, total_results: 0 })),
      getPosterUrl: vi.fn().mockReturnValue(null),
      getBackdropUrl: vi.fn().mockReturnValue(null),
      getProfileUrl: vi.fn().mockReturnValue(null),
      getImageUrl: vi.fn().mockReturnValue(null),
    };

    const mockMovieRepository = {
      getMetadataByTmdbId$: vi.fn().mockReturnValue(of(undefined)),
      getAllMetadata$: vi.fn().mockReturnValue(of([])),
    };

    const mockAuthService = {
      isLoggedIn: signal(false),
      isDemoUser: signal(false),
    };

    const mockTvRepository = {
      getAllTvMetadata$: vi.fn().mockReturnValue(of([])),
      getTvMetadataByTmdbId$: vi.fn().mockReturnValue(of(undefined)),
    };

    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: TmdbApi, useValue: mockTmdbApi },
        { provide: AuthService, useValue: mockAuthService },
        { provide: DemoService, useValue: mockDemoService },
        { provide: MovieRepository, useValue: mockMovieRepository },
        { provide: TvRepository, useValue: mockTvRepository },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display demo callout when unauthenticated and library is empty', () => {
    const el = fixture.nativeElement as HTMLElement;
    const callout = el.querySelector('[data-testid="home-demo-callout"]');
    expect(callout).toBeTruthy();

    const btn = el.querySelector('[data-testid="home-demo-button"] button') as HTMLButtonElement;
    expect(btn).toBeTruthy();
    btn.click();
    expect(mockDemoService.activateDemo).toHaveBeenCalled();
  });
});
