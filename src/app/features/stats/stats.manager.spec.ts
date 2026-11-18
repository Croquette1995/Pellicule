import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { vi } from 'vitest';
import { GenreEntity } from '@models/entities/genre.entity';
import { MovieEntity } from '@models/entities/movie.entity';
import { UserMetadata } from '@models/entities/user-metadata';
import { WatchLogEntity } from '@models/entities/watch-log.entity';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { TmdbConfigService } from '@services/api/tmdb-config.service';
import { DemoService } from '@services/demo.service';
import { MovieService } from '@services/movie';
import { MovieRepository } from '../../repositories/movie.repository';
import { WatchLogRepository } from '../../repositories/watch-log.repository';
import { FALLBACK_RUNTIME_MINUTES, StatsManager } from './stats.manager';

describe('StatsManager', () => {
  let manager: StatsManager;
  let movies$: BehaviorSubject<MovieEntity[]>;
  let metadata$: BehaviorSubject<UserMetadata[]>;
  let genres$: BehaviorSubject<GenreEntity[]>;
  let logs$: BehaviorSubject<WatchLogEntity[]>;

  let mockMovieService: {
    isBackfillingMetadata: ReturnType<typeof signal<boolean>>;
    backfillMissingMovieMetadata: ReturnType<typeof vi.fn>;
    navigateToMovie: ReturnType<typeof vi.fn>;
  };
  let mockDemoService: {
    isDemoActive: ReturnType<typeof signal<boolean>>;
    isBusy: ReturnType<typeof signal<boolean>>;
    activateDemo: ReturnType<typeof vi.fn>;
  };
  let isTmdbConfiguredSig: ReturnType<typeof signal<boolean>>;

  const currentYear = new Date().getFullYear();

  const sampleMovies: MovieEntity[] = [
    {
      id: 'm1',
      tmdbId: 539,
      title: 'Psychose',
      poster_path: '/psycho.jpg',
      release_date: '1960-06-22',
      overview: 'Motel',
      votes: 8.4,
      genreIds: [27, 53],
      runtime: 109,
    },
    {
      id: 'm2',
      tmdbId: 62,
      title: '2001 : L’Odyssée de l’espace',
      poster_path: '/2001.jpg',
      release_date: '1968-04-02',
      overview: 'Monolithe',
      votes: 8.1,
      genreIds: [878, 12],
      runtime: 149,
    },
    {
      id: 'm3',
      tmdbId: 550,
      title: 'Fight Club',
      poster_path: '/fc.jpg',
      release_date: '1999-10-15',
      overview: 'Savon',
      votes: 8.4,
      genreIds: [18, 53],
      // runtime volontairement absent pour tester le fallback 115 min
    },
    {
      id: 'm4',
      tmdbId: 438631,
      title: 'Dune',
      poster_path: '/dune.jpg',
      release_date: '2021-09-15',
      overview: 'Arrakis',
      votes: 7.8,
      genreIds: [878, 12],
      runtime: 155,
    },
    {
      id: 'm5',
      tmdbId: 19,
      title: 'Metropolis',
      poster_path: null,
      release_date: '1927-02-06',
      overview: 'Cité futuriste',
      votes: 8.1,
      genreIds: [878, 18],
      runtime: 148,
    },
  ];

  const sampleMetadata: UserMetadata[] = [
    {
      id: 'meta-1',
      tmdbId: 539,
      isOwned: true,
      isWatched: true,
      personalRating: 9,
      addedAt: new Date(`${currentYear}-02-10T10:00:00Z`),
    },
    {
      id: 'meta-2',
      tmdbId: 62,
      isOwned: true,
      isWatched: true,
      personalRating: 10,
      addedAt: new Date(`${currentYear - 1}-05-12T10:00:00Z`),
    },
    {
      id: 'meta-3',
      tmdbId: 550,
      isOwned: false,
      isWatched: true, // vu hors collection physique
      personalRating: 7,
      addedAt: new Date(`${currentYear}-03-14T10:00:00Z`),
    },
    {
      id: 'meta-4',
      tmdbId: 438631,
      isOwned: true,
      isWatched: false,
      personalRating: null,
      addedAt: new Date(`${currentYear - 1}-11-20T10:00:00Z`),
    },
    {
      id: 'meta-5',
      tmdbId: 19,
      isOwned: false,
      isWatched: false,
      personalRating: null,
      addedAt: new Date(`${currentYear - 2}-01-05T10:00:00Z`),
    },
  ];

  const sampleGenres: GenreEntity[] = [
    { id: '12', tmdbId: 12, name: 'Aventure' },
    { id: '18', tmdbId: 18, name: 'Drame' },
    { id: '27', tmdbId: 27, name: 'Horreur' },
    { id: '53', tmdbId: 53, name: 'Thriller' },
    { id: '878', tmdbId: 878, name: 'Science-Fiction' },
  ];

  const sampleLogs: WatchLogEntity[] = [
    {
      id: 'log-1',
      tmdbId: 62,
      watchedAt: `${currentYear}-04-18`,
      rating: 10,
      review: 'Revoir 2001 en 70mm.',
      context: 'cinema',
      isRewatch: true,
      createdAt: new Date(`${currentYear}-04-18T21:00:00Z`),
    },
  ];

  beforeEach(() => {
    movies$ = new BehaviorSubject<MovieEntity[]>(sampleMovies);
    metadata$ = new BehaviorSubject<UserMetadata[]>(sampleMetadata);
    genres$ = new BehaviorSubject<GenreEntity[]>(sampleGenres);
    logs$ = new BehaviorSubject<WatchLogEntity[]>(sampleLogs);

    isTmdbConfiguredSig = signal(false);

    mockMovieService = {
      isBackfillingMetadata: signal(false),
      backfillMissingMovieMetadata: vi.fn().mockResolvedValue(0),
      navigateToMovie: vi.fn(),
    };

    mockDemoService = {
      isDemoActive: signal(false),
      isBusy: signal(false),
      activateDemo: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        StatsManager,
        {
          provide: MovieRepository,
          useValue: {
            getAllMovies$: () => movies$.asObservable(),
            getAllMetadata$: () => metadata$.asObservable(),
            getAllGenres$: () => genres$.asObservable(),
          },
        },
        { provide: WatchLogRepository, useValue: { getAllLogs$: () => logs$.asObservable() } },
        { provide: MovieService, useValue: mockMovieService },
        { provide: TmdbApi, useValue: { getPosterUrl: (p: string | null) => (p ? `img:${p}` : null) } },
        { provide: TmdbConfigService, useValue: { isConfigured: isTmdbConfiguredSig } },
        { provide: DemoService, useValue: mockDemoService },
      ],
    });

    manager = TestBed.inject(StatsManager);
  });

  it('should detect empty library when fewer than 3 movies exist', () => {
    expect(manager.vm().isEmptyLibrary).toBe(false);

    movies$.next(sampleMovies.slice(0, 2));
    expect(manager.vm().isEmptyLibrary).toBe(true);
    expect(manager.vm().totalMoviesInDb).toBe(2);

    movies$.next([]);
    expect(manager.vm().isEmptyLibrary).toBe(true);
    expect(manager.vm().counters.completionRate).toBe(0);
    expect(manager.vm().counters.formattedHours).toBe('0 h');
  });

  it('should compute accurate key counters, completion rate and cinema hours with runtime fallback', () => {
    const counters = manager.vm().counters;

    expect(counters.totalMovies).toBe(5);
    expect(counters.ownedCount).toBe(3); // 539, 62, 438631
    expect(counters.watchedCount).toBe(3); // 539, 62, 550
    expect(counters.ownedWatchedCount).toBe(2); // 539, 62
    expect(counters.completionRate).toBe(67); // Math.round(2/3 * 100)

    // 109 (Psychose) + 149 (2001) + 115 (fallback Fight Club) = 373 min = 6 h 13
    expect(counters.totalMinutes).toBe(109 + 149 + FALLBACK_RUNTIME_MINUTES);
    expect(counters.formattedHours).toBe('6 h 13');
    expect(counters.measuredRuntimeCount).toBe(2);
    expect(counters.estimatedRuntimeCount).toBe(1);
    expect(counters.watchLogsCount).toBe(1);
    expect(counters.cinemaLogsCount).toBe(1);
  });

  it('should compute decade distribution from 1950s to 2020s plus pre-1950 bucket when present', () => {
    const decades = manager.vm().decades;
    const byKey = new Map(decades.map((d) => [d.key, d]));

    expect(byKey.get('pre-1950')?.count).toBe(1); // Metropolis 1927
    expect(byKey.get('1950')?.count).toBe(0);
    expect(byKey.get('1960')?.count).toBe(2); // Psychose 1960 + 2001 (1968)
    expect(byKey.get('1960')?.isPeak).toBe(true);
    expect(byKey.get('1990')?.count).toBe(1); // Fight Club 1999
    expect(byKey.get('2020')?.count).toBe(1); // Dune 2021
  });

  it('should rank top genres by crossing movies and db.genres', () => {
    const topGenres = manager.vm().topGenres;

    expect(topGenres[0]).toMatchObject({
      tmdbId: 878,
      name: 'Science-Fiction',
      count: 3, // 2001, Dune, Metropolis
      rank: 1,
      sharePercent: 60,
    });
    expect(topGenres.map((g) => g.name)).toContain('Thriller');
    expect(topGenres.map((g) => g.name)).toContain('Drame');
  });

  it('should compute cinephile exigence index and top rated movies', () => {
    const exigence = manager.vm().exigence;

    // Rated: 539 (9 vs 8.4), 62 (10 vs 8.1), 550 (7 vs 8.4)
    // Personal avg = (9 + 10 + 7) / 3 = 8.666 -> 8.7
    // TMDB avg = (8.4 + 8.1 + 8.4) / 3 = 8.3
    // Delta = +0.4 -> En phase avec la critique
    expect(exigence.ratedCount).toBe(3);
    expect(exigence.personalAvg).toBe(8.7);
    expect(exigence.tmdbAvg).toBe(8.3);
    expect(exigence.delta).toBe(0.4);
    expect(exigence.verdictLabel).toBe('Proche de la moyenne');
    expect(exigence.topRatedMovies.map((m) => m.tmdbId)).toEqual([62, 539, 550]);

    // Teste un profil sévère (delta <= -0.5)
    metadata$.next([
      { ...sampleMetadata[0], personalRating: 5 },
      { ...sampleMetadata[1], personalRating: 6 },
      { ...sampleMetadata[2], personalRating: 5 },
      sampleMetadata[3],
      sampleMetadata[4],
    ]);
    expect(manager.vm().exigence.delta).toBe(-3);
    expect(manager.vm().exigence.verdictLabel).toBe('Plus sévère que la moyenne');
  });

  it('should filter all metrics for "this_year" using addedAt and watchLogs', () => {
    manager.setPeriod('this_year');

    // Inclus cette année: 539 (addedAt), 550 (addedAt), 62 (watchLog cette année)
    // Exclus: 438631 (année précédente), 19 (il y a 2 ans)
    const vm = manager.vm();
    expect(vm.counters.totalMovies).toBe(3);
    expect(vm.counters.ownedCount).toBe(2); // 539, 62
    expect(vm.counters.watchedCount).toBe(3); // 539, 550, 62
    expect(vm.counters.completionRate).toBe(100);
    expect(vm.decades.find((d) => d.key === '2020')?.count).toBe(0);
    expect(vm.decades.find((d) => d.key === 'pre-1950')).toBeUndefined();
  });

  it('should trigger metadata backfill once when TMDB is configured and runtimes are missing', async () => {
    isTmdbConfiguredSig.set(true);

    await manager.triggerBackfillIfNeeded();
    await manager.triggerBackfillIfNeeded();

    expect(mockMovieService.backfillMissingMovieMetadata).toHaveBeenCalledTimes(1);
    expect(mockMovieService.backfillMissingMovieMetadata).toHaveBeenCalledWith(15);

    await manager.triggerBackfillIfNeeded(true);
    expect(mockMovieService.backfillMissingMovieMetadata).toHaveBeenCalledTimes(2);
  });
});
