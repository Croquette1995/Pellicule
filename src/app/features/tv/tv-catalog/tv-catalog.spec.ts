import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { TvCatalogComponent } from './tv-catalog';
import { TvCatalogManager } from './tv-catalog.manager';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { TvRepository } from '../../../repositories/tv.repository';

describe('TvCatalogComponent', () => {
  let component: TvCatalogComponent;
  let fixture: ComponentFixture<TvCatalogComponent>;
  let manager: TvCatalogManager;

  beforeEach(async () => {
    const mockTmdbApi = {
      getTvPopular: vi.fn().mockReturnValue(
        of({
          page: 1,
          results: [
            {
              id: 10,
              name: 'Andor',
              poster_path: '/andor.jpg',
              backdrop_path: null,
              first_air_date: '2022-09-21',
              overview: 'Rebellion',
              vote_average: 8.2,
              vote_count: 500,
              genre_ids: [10765],
              origin_country: ['US'],
              original_language: 'en',
              original_name: 'Andor',
              popularity: 90,
            },
          ],
          total_pages: 3,
          total_results: 60,
        })
      ),
      getTvGenres: vi.fn().mockReturnValue(of({ genres: [{ id: 10765, name: 'Sci-Fi' }] })),
      searchTv: vi.fn().mockReturnValue(of({ page: 1, results: [], total_pages: 1, total_results: 0 })),
      getPosterUrl: vi.fn((path: string | null) => (path ? `https://img${path}` : null)),
    };

    const mockTvRepo = {
      getAllTvMetadata$: vi.fn().mockReturnValue(of([])),
      getTvMetadataByTmdbId$: vi.fn().mockReturnValue(of(undefined)),
    };

    await TestBed.configureTestingModule({
      imports: [TvCatalogComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: TmdbApi, useValue: mockTmdbApi },
        { provide: TvRepository, useValue: mockTvRepo },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TvCatalogComponent);
    component = fixture.componentInstance;
    manager = fixture.debugElement.injector.get(TvCatalogManager);
    await fixture.whenStable();
  });

  it('should create and load popular TV shows', () => {
    expect(component).toBeTruthy();
    expect(manager.vm().items.length).toBe(1);
    expect(manager.vm().items[0].card.title).toBe('Andor');
  });

  it('should toggle search active state when query length >= 2', () => {
    manager.setQuery('a');
    expect(manager.vm().isSearchActive).toBe(false);

    manager.setQuery('Dark');
    expect(manager.vm().isSearchActive).toBe(true);

    manager.clearSearch();
    expect(manager.vm().query).toBe('');
    expect(manager.vm().isSearchActive).toBe(false);
  });
});
