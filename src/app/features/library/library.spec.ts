import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Library } from './library';
import { LibraryManager } from './library.manager';
import { AppDb } from '@services/database-service';
import { MovieService } from '@services/movie';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieRepository } from '../../repositories/movie.repository';
import { MovieEntity } from '@models/entities/movie.entity';
import { GenreEntity } from '@models/entities/genre.entity';
import { UserMetadata } from '@models/entities/user-metadata';

describe('Library', () => {
  let component: Library;
  let fixture: ComponentFixture<Library>;
  let manager: LibraryManager;
  let mockMovieService: {
    toggleOwned: ReturnType<typeof vi.fn>;
    toggleWatched: ReturnType<typeof vi.fn>;
    navigateToMovie: ReturnType<typeof vi.fn>;
  };

  const mockMovies: MovieEntity[] = [
    {
      id: 'm1',
      tmdbId: 1,
      title: 'Film 1',
      release_date: '2020-01-01',
      poster_path: '/path1',
      genreIds: [1, 2],
      votes: 7.5,
      overview: 'Overview 1',
    },
    {
      id: 'm2',
      tmdbId: 2,
      title: 'Film 2',
      release_date: '2021-01-01',
      poster_path: '/path2',
      genreIds: [2, 3],
      votes: 8.0,
      overview: 'Overview 2',
    },
  ];

  const mockGenres: GenreEntity[] = [
    { id: '1', tmdbId: 1, name: 'Action' },
    { id: '2', tmdbId: 2, name: 'Comedy' },
    { id: '3', tmdbId: 3, name: 'Drama' },
  ];

  const mockMetadata: UserMetadata[] = [
    { id: 'u1', tmdbId: 1, isOwned: true, isWatched: false, personalRating: null, addedAt: new Date() },
    { id: 'u2', tmdbId: 2, isOwned: true, isWatched: true, personalRating: 8, addedAt: new Date() },
  ];

  beforeEach(async () => {
    const mockAppDb = {
      movies: { toArray: vi.fn().mockResolvedValue(mockMovies) },
      genres: { toArray: vi.fn().mockResolvedValue(mockGenres) },
      userMetadata: {
        toArray: vi.fn().mockResolvedValue(mockMetadata),
        filter: vi.fn((pred: (m: UserMetadata) => boolean) => ({
          toArray: vi.fn().mockResolvedValue(mockMetadata.filter(pred)),
        })),
      },
    };

    mockMovieService = {
      toggleOwned: vi.fn().mockResolvedValue(undefined),
      toggleWatched: vi.fn().mockResolvedValue(undefined),
      navigateToMovie: vi.fn(),
    };

    const mockTmdbApi = {
      getPosterUrl: vi.fn((path: string | null, size = 'w185') =>
        path ? `https://image.tmdb.org/t/p/${size}${path}` : null
      ),
    };

    await TestBed.configureTestingModule({
      imports: [Library],
      providers: [
        { provide: AppDb, useValue: mockAppDb },
        { provide: MovieRepository, useValue: {} },
        { provide: MovieService, useValue: mockMovieService },
        { provide: TmdbApi, useValue: mockTmdbApi },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Library);
    component = fixture.componentInstance;
    manager = fixture.debugElement.injector.get(LibraryManager);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(manager).toBeTruthy();
  });

  it('should reset filters via manager', () => {
    manager.setSearch('test');
    manager.toggleGenre(1);
    manager.setStartYear(2000);
    manager.setEndYear(2020);
    manager.selectDecade(2010);

    manager.resetFilters();

    expect(manager.searchTerm()).toBe('');
    expect(manager.selectedGenreIds().length).toBe(0);
    expect(manager.startYear()).toBeNull();
    expect(manager.endYear()).toBeNull();
    expect(manager.selectedDecades().length).toBe(0);
  });

  it('should update search term and reset page', () => {
    manager.setPage(2);
    manager.setSearch('new search');
    expect(manager.searchTerm()).toBe('new search');
    expect(manager.pageIndex()).toBe(0);
  });

  it('should select and deselect decade', () => {
    manager.selectDecade(2010);
    expect(manager.selectedDecades()).toContain(2010);
    expect(manager.startYear()).toBeNull();
    expect(manager.endYear()).toBeNull();
    expect(manager.pageIndex()).toBe(0);

    manager.selectDecade(2010);
    expect(manager.selectedDecades()).not.toContain(2010);
  });

  it('should navigate to movie details', () => {
    manager.navigateToDetails(1);
    expect(mockMovieService.navigateToMovie).toHaveBeenCalledWith(1);
  });
});
