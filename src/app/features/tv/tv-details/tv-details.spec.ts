import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { TvDetailsComponent } from './tv-details';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { TvRepository } from '../../../repositories/tv.repository';

describe('TvDetailsComponent', () => {
  let component: TvDetailsComponent;
  let fixture: ComponentFixture<TvDetailsComponent>;

  beforeEach(async () => {
    const mockTmdbApi = {
      getTvPopular: vi.fn().mockReturnValue(of({ page: 1, results: [], total_pages: 1, total_results: 0 })),
      getTvGenres: vi.fn().mockReturnValue(of({ genres: [] })),
      searchTv: vi.fn().mockReturnValue(of({ page: 1, results: [], total_pages: 1, total_results: 0 })),
      getTvDetails: vi.fn().mockReturnValue(of(null)),
      getTvCredits: vi.fn().mockReturnValue(of({ id: 456, cast: [], crew: [] })),
      getTvVideos: vi.fn().mockReturnValue(of({ id: 456, results: [] })),
      getTvRecommendations: vi.fn().mockReturnValue(of({ page: 1, results: [], total_pages: 1, total_results: 0 })),
      getTvWatchProviders: vi.fn().mockReturnValue(of({ id: 456, results: {} })),
      getTvSeasonDetails: vi.fn().mockReturnValue(of(null)),
      getPosterUrl: vi.fn().mockReturnValue(null),
      getBackdropUrl: vi.fn().mockReturnValue(null),
      getProfileUrl: vi.fn().mockReturnValue(null),
      getImageUrl: vi.fn().mockReturnValue(null),
      getSafeVideoUrl: vi.fn().mockReturnValue(''),
    };

    const mockTvRepo = {
      getAllTvMetadata$: vi.fn().mockReturnValue(of([])),
      getTvMetadataByTmdbId$: vi.fn().mockReturnValue(of(undefined)),
      getTvMetadataByTmdbId: vi.fn().mockResolvedValue(undefined),
      getTvShowByTmdbId: vi.fn().mockResolvedValue(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [TvDetailsComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: TmdbApi, useValue: mockTmdbApi },
        { provide: TvRepository, useValue: mockTvRepo },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TvDetailsComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('id', '456');
    await fixture.whenStable();
  });

  it('should create and switch tabs', () => {
    expect(component).toBeTruthy();
    expect(component.activeMainTab()).toBe('overview');

    component.setMainTab('seasons');
    expect(component.activeMainTab()).toBe('seasons');
  });
});
