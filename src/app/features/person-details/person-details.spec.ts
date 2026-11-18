import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { PersonDetailsComponent } from './person-details';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieRepository } from '../../repositories/movie.repository';

describe('PersonDetailsComponent', () => {
  let component: PersonDetailsComponent;
  let fixture: ComponentFixture<PersonDetailsComponent>;

  beforeEach(async () => {
    const mockTmdbApi = {
      getMoviePopular: vi.fn().mockReturnValue(of({ results: [] })),
      getMovieNowPlaying: vi.fn().mockReturnValue(of({ results: [] })),
      getGenres: vi.fn().mockReturnValue(of({ genres: [] })),
      getMovieCredits: vi.fn().mockReturnValue(of({ cast: [], crew: [] })),
      getPersonDetails: vi.fn().mockReturnValue(of(null)),
      getPersonMovieCredits: vi.fn().mockReturnValue(of({ cast: [], crew: [] })),
      getPersonTvCredits: vi.fn().mockReturnValue(of({ cast: [], crew: [] })),
      getPosterUrl: vi.fn().mockReturnValue(null),
      getProfileUrl: vi.fn().mockReturnValue(null),
      getImageUrl: vi.fn().mockReturnValue(null),
    };

    const mockMovieRepository = {
      getMetadataByTmdbId$: vi.fn().mockReturnValue(of(undefined)),
    };

    await TestBed.configureTestingModule({
      imports: [PersonDetailsComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '42' }) } },
        },
        { provide: TmdbApi, useValue: mockTmdbApi },
        { provide: MovieRepository, useValue: mockMovieRepository },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PersonDetailsComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
