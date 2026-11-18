import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { vi } from 'vitest';
import { GenreEntity } from '@models/entities/genre.entity';
import { MovieEntity } from '@models/entities/movie.entity';
import { WatchLogEntity } from '@models/entities/watch-log.entity';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieService } from '@services/movie';
import { ToastService } from '@services/toast.service';
import { MovieRepository } from '../../repositories/movie.repository';
import { WatchLogRepository } from '../../repositories/watch-log.repository';
import { DiaryManager } from './diary.manager';

describe('DiaryManager', () => {
  let manager: DiaryManager;
  let logs$: BehaviorSubject<WatchLogEntity[]>;
  let movies$: BehaviorSubject<MovieEntity[]>;
  let genres$: BehaviorSubject<GenreEntity[]>;
  let mockMovieService: {
    navigateToMovie: ReturnType<typeof vi.fn>;
    updateWatchLog: ReturnType<typeof vi.fn>;
    deleteWatchLog: ReturnType<typeof vi.fn>;
  };

  const sampleMovies: MovieEntity[] = [
    {
      id: 'm1',
      tmdbId: 539,
      title: 'Psychose',
      poster_path: '/psycho.jpg',
      release_date: '1960-06-22',
      overview: 'Motel',
      votes: 8.4,
      genreIds: [27],
    },
    {
      id: 'm2',
      tmdbId: 62,
      title: '2001 : L’Odyssée de l’espace',
      poster_path: '/2001.jpg',
      release_date: '1968-04-02',
      overview: 'Monolithe',
      votes: 8.1,
      genreIds: [878],
    },
  ];

  const sampleLogs: WatchLogEntity[] = [
    {
      id: 'l1',
      tmdbId: 539,
      watchedAt: '2026-11-18',
      rating: 9,
      review: 'Atmosphère incroyable en copie restaurée.',
      favoriteQuote: 'Nous devenons tous un peu fous parfois.',
      context: 'cinema',
      isRewatch: true,
      createdAt: new Date('2026-11-18T21:00:00Z'),
    },
    {
      id: 'l2',
      tmdbId: 62,
      watchedAt: '2026-11-05',
      rating: 10,
      review: 'Hypnotique du début à la fin.',
      context: 'home',
      isRewatch: false,
      createdAt: new Date('2026-11-05T20:00:00Z'),
    },
    {
      id: 'l3',
      tmdbId: 539,
      watchedAt: '2025-10-31',
      rating: 8,
      review: 'Séance Halloween.',
      context: 'festival',
      isRewatch: false,
      createdAt: new Date('2025-10-31T22:00:00Z'),
    },
  ];

  beforeEach(() => {
    logs$ = new BehaviorSubject<WatchLogEntity[]>(sampleLogs);
    movies$ = new BehaviorSubject<MovieEntity[]>(sampleMovies);
    genres$ = new BehaviorSubject<GenreEntity[]>([
      { id: '27', tmdbId: 27, name: 'Horreur' },
      { id: '878', tmdbId: 878, name: 'Science-Fiction' },
    ]);

    mockMovieService = {
      navigateToMovie: vi.fn(),
      updateWatchLog: vi.fn().mockResolvedValue(undefined),
      deleteWatchLog: vi.fn().mockResolvedValue(undefined),
    };

    TestBed.configureTestingModule({
      providers: [
        DiaryManager,
        { provide: WatchLogRepository, useValue: { getAllLogs$: () => logs$.asObservable() } },
        {
          provide: MovieRepository,
          useValue: {
            getAllMovies$: () => movies$.asObservable(),
            getAllGenres$: () => genres$.asObservable(),
          },
        },
        { provide: MovieService, useValue: mockMovieService },
        { provide: TmdbApi, useValue: { getPosterUrl: (p: string | null) => (p ? `img:${p}` : null) } },
        ToastService,
      ],
    });

    manager = TestBed.inject(DiaryManager);
  });

  it('should group entries chronologically by month and year', () => {
    const groups = manager.vm().groups;
    expect(groups.map((g) => g.key)).toEqual(['2026-11', '2025-10']);
    expect(groups[0].entries.map((e) => e.log.id)).toEqual(['l1', 'l2']);
    expect(groups[1].entries.map((e) => e.log.id)).toEqual(['l3']);
    expect(manager.vm().availableYears).toEqual([2026, 2025]);
  });

  it('should compute accurate statistics across filtered logs', () => {
    const stats = manager.vm().stats;
    expect(stats.totalLogs).toBe(3);
    expect(stats.filteredLogs).toBe(3);
    expect(stats.uniqueFilms).toBe(2);
    expect(stats.rewatchCount).toBe(1);
    expect(stats.cinemaCount).toBe(1);
    expect(stats.averageRating).toBe(9);
  });

  it('should filter by year, month, context, rewatch and text search', () => {
    manager.setYear(2026);
    expect(manager.vm().stats.filteredLogs).toBe(2);

    manager.setContext('cinema');
    expect(manager.vm().stats.filteredLogs).toBe(1);
    expect(manager.vm().groups[0].entries[0].title).toBe('Psychose');

    manager.resetFilters();
    expect(manager.vm().stats.filteredLogs).toBe(3);

    manager.toggleRewatchOnly();
    expect(manager.vm().stats.filteredLogs).toBe(1);
    manager.toggleRewatchOnly();

    manager.setSearch('Halloween');
    expect(manager.vm().stats.filteredLogs).toBe(1);
    expect(manager.vm().groups[0].entries[0].log.id).toBe('l3');

    manager.resetFilters();
    manager.toggleMonth(9); // Octobre (0-indexed)
    expect(manager.vm().selectedYear).toBe(2026);
    expect(manager.vm().stats.filteredLogs).toBe(0);
    manager.toggleMonth(9); // Toggle off
    expect(manager.vm().selectedMonth).toBeNull();
  });

  it('should compute active months on the 35mm timeline for the active year', () => {
    expect(manager.vm().timelineYear).toBe(2026);
    expect(manager.vm().activeMonthsInTimelineYear).toEqual([10]); // Novembre
    manager.setYear(2025);
    expect(manager.vm().activeMonthsInTimelineYear).toEqual([9]); // Octobre
  });

  it('should delegate edit and delete operations to MovieService', async () => {
    const entry = manager.vm().groups[0].entries[0];
    manager.openEditModal(entry);
    await manager.saveEdit({
      watchedAt: '2026-11-18',
      context: 'cinema',
      isRewatch: true,
      rating: 10,
      review: 'Modifié',
      favoriteQuote: '',
    });
    expect(mockMovieService.updateWatchLog).toHaveBeenCalledWith('l1', {
      watchedAt: '2026-11-18',
      context: 'cinema',
      isRewatch: true,
      rating: 10,
      review: 'Modifié',
      favoriteQuote: '',
    });

    manager.requestDelete(entry);
    await manager.confirmDelete();
    expect(mockMovieService.deleteWatchLog).toHaveBeenCalledWith('l1');
  });
});
