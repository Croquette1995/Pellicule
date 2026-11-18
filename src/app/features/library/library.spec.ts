import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Library } from './library';
import { LibraryManager } from './library.manager';
import { MovieService } from '@services/movie';
import { TvService } from '@services/tv.service';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieRepository } from '../../repositories/movie.repository';
import { TvRepository } from '../../repositories/tv.repository';
import { MovieEntity } from '@models/entities/movie.entity';
import { TvShowEntity } from '@models/entities/tv-show.entity';
import { GenreEntity } from '@models/entities/genre.entity';
import { UserMetadata } from '@models/entities/user-metadata';
import { TvMetadata } from '@models/entities/tv-metadata';

describe('Library', () => {
  let component: Library;
  let fixture: ComponentFixture<Library>;
  let manager: LibraryManager;
  let mockMovieService: {
    toggleOwned: ReturnType<typeof vi.fn>;
    toggleWatched: ReturnType<typeof vi.fn>;
    navigateToMovie: ReturnType<typeof vi.fn>;
  };
  let mockTvService: {
    toggleOwned: ReturnType<typeof vi.fn>;
    setStatus: ReturnType<typeof vi.fn>;
    navigateToTv: ReturnType<typeof vi.fn>;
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

  const mockTvShows: TvShowEntity[] = [
    {
      id: 't1',
      tmdbId: 100,
      name: 'Série 1',
      first_air_date: '2022-03-01',
      poster_path: '/tv1',
      genreIds: [3],
      votes: 8.6,
      overview: 'TV Overview 1',
      numberOfSeasons: 2,
      numberOfEpisodes: 18,
    },
    {
      id: 't2',
      tmdbId: 200,
      name: 'Série 2',
      first_air_date: '2019-05-01',
      poster_path: '/tv2',
      genreIds: [1],
      votes: 9.0,
      overview: 'TV Overview 2',
      numberOfSeasons: 1,
      numberOfEpisodes: 8,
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

  const mockTvMetadata: TvMetadata[] = [
    {
      id: 'tm1',
      tmdbId: 100,
      isOwned: true,
      status: 'watching',
      watchedEpisodes: ['S1E1', 'S1E2'],
      personalRating: 9,
      addedAt: new Date(),
    },
    {
      id: 'tm2',
      tmdbId: 200,
      isOwned: false,
      status: 'completed',
      watchedEpisodes: ['S1E1'],
      personalRating: 10,
      addedAt: new Date(),
    },
  ];

  beforeEach(async () => {
    const mockMovieRepository = {
      getAllMovies$: vi.fn().mockReturnValue(of(mockMovies)),
      getAllGenres$: vi.fn().mockReturnValue(of(mockGenres)),
      getAllMetadata$: vi.fn().mockReturnValue(of(mockMetadata)),
      getOwnedTmdbIds$: vi.fn().mockReturnValue(
        of(new Set(mockMetadata.filter((m) => m.isOwned).map((m) => m.tmdbId)))
      ),
      getWatchlistTmdbIds$: vi.fn().mockReturnValue(
        of(new Set(mockMetadata.filter((m) => !m.isWatched).map((m) => m.tmdbId)))
      ),
    };

    const mockTvRepository = {
      getAllTvShows$: vi.fn().mockReturnValue(of(mockTvShows)),
      getAllTvMetadata$: vi.fn().mockReturnValue(of(mockTvMetadata)),
    };

    mockMovieService = {
      toggleOwned: vi.fn().mockResolvedValue(undefined),
      toggleWatched: vi.fn().mockResolvedValue(undefined),
      navigateToMovie: vi.fn(),
    };

    mockTvService = {
      toggleOwned: vi.fn().mockResolvedValue(undefined),
      setStatus: vi.fn().mockResolvedValue(undefined),
      navigateToTv: vi.fn(),
    };

    const mockTmdbApi = {
      getPosterUrl: vi.fn((path: string | null, size = 'w185') =>
        path ? `https://image.tmdb.org/t/p/${size}${path}` : null
      ),
    };

    await TestBed.configureTestingModule({
      imports: [Library],
      providers: [
        { provide: MovieRepository, useValue: mockMovieRepository },
        { provide: TvRepository, useValue: mockTvRepository },
        { provide: MovieService, useValue: mockMovieService },
        { provide: TvService, useValue: mockTvService },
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
    manager.setMediaTypeFilter('tv');
    manager.setTvStatusFilter('watching');
    manager.toggleGenre(1);
    manager.setStartYear(2000);
    manager.setEndYear(2020);
    manager.selectDecade(2010);

    manager.resetFilters();

    expect(manager.searchTerm()).toBe('');
    expect(manager.mediaTypeFilter()).toBe('all');
    expect(manager.tvStatusFilter()).toBe('all');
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

  it('should filter by media type (all, movie, tv) and tv status', async () => {
    // Attendre l'émission asynchrone des liveQuery Dexie
    await vi.waitFor(() => {
      expect(manager.vm().data.length).toBe(3);
    });

    manager.setMediaTypeFilter('movie');
    expect(manager.vm().data.every((i) => i.mediaType === 'movie')).toBe(true);
    expect(manager.vm().data.length).toBe(2);

    manager.setMediaTypeFilter('tv');
    expect(manager.vm().data.every((i) => i.mediaType === 'tv')).toBe(true);
    expect(manager.vm().data.length).toBe(1);

    // Switch to all tab to include completed non-owned TV show
    manager.setTab('all');
    expect(manager.vm().data.length).toBe(2);

    manager.setTvStatusFilter('completed');
    expect(manager.vm().data.length).toBe(1);
    expect(manager.vm().data[0].tmdbId).toBe(200);
  });

  it('should navigate to movie or tv details based on mediaType', () => {
    manager.navigateToDetails(1, 'movie');
    expect(mockMovieService.navigateToMovie).toHaveBeenCalledWith(1);

    manager.navigateToDetails(100, 'tv');
    expect(mockTvService.navigateToTv).toHaveBeenCalledWith(100);
  });

  it('should expose personalRating, sort by personalRating keeping null last, and filter ratedOnly', async () => {
    await vi.waitFor(() => {
      expect(manager.vm().data.length).toBe(3);
    });

    const film1 = manager.vm().data.find((i) => i.tmdbId === 1);
    const film2 = manager.vm().data.find((i) => i.tmdbId === 2);
    const tv1 = manager.vm().data.find((i) => i.tmdbId === 100);

    expect(film1?.personalRating).toBeNull();
    expect(film2?.personalRating).toBe(8);
    expect(tv1?.personalRating).toBe(9);

    // Sort asc: 8, 9, null
    manager.toggleSort('personalRating');
    expect(manager.vm().data.map((i) => i.personalRating)).toEqual([8, 9, null]);

    // Sort desc: 9, 8, null
    manager.toggleSort('personalRating');
    expect(manager.vm().data.map((i) => i.personalRating)).toEqual([9, 8, null]);

    // Filter ratedOnly
    manager.toggleRatedOnly();
    expect(manager.vm().ratedOnly).toBe(true);
    expect(manager.vm().data.every((i) => i.personalRating !== null)).toBe(true);
    expect(manager.vm().data.length).toBe(2);
  });
});
