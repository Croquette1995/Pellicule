import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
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
import { StatsComponent } from './stats';

describe('StatsComponent', () => {
  let component: StatsComponent;
  let fixture: ComponentFixture<StatsComponent>;
  let movies$: BehaviorSubject<MovieEntity[]>;
  let metadata$: BehaviorSubject<UserMetadata[]>;
  let mockDemoService: {
    isDemoActive: ReturnType<typeof signal<boolean>>;
    isBusy: ReturnType<typeof signal<boolean>>;
    activateDemo: ReturnType<typeof vi.fn>;
  };

  const sampleMovies: MovieEntity[] = [
    {
      id: 'm1',
      tmdbId: 539,
      title: 'Psychose',
      poster_path: null,
      release_date: '1960-06-22',
      overview: '',
      votes: 8.4,
      genreIds: [27],
      runtime: 109,
    },
    {
      id: 'm2',
      tmdbId: 62,
      title: '2001 : L’Odyssée de l’espace',
      poster_path: null,
      release_date: '1968-04-02',
      overview: '',
      votes: 8.1,
      genreIds: [878],
      runtime: 149,
    },
    {
      id: 'm3',
      tmdbId: 550,
      title: 'Fight Club',
      poster_path: null,
      release_date: '1999-10-15',
      overview: '',
      votes: 8.4,
      genreIds: [18],
      runtime: 139,
    },
  ];

  const sampleMetadata: UserMetadata[] = [
    { id: '1', tmdbId: 539, isOwned: true, isWatched: true, personalRating: 9, addedAt: new Date() },
    { id: '2', tmdbId: 62, isOwned: true, isWatched: true, personalRating: 10, addedAt: new Date() },
    { id: '3', tmdbId: 550, isOwned: true, isWatched: false, personalRating: null, addedAt: new Date() },
  ];

  beforeEach(async () => {
    movies$ = new BehaviorSubject<MovieEntity[]>(sampleMovies);
    metadata$ = new BehaviorSubject<UserMetadata[]>(sampleMetadata);
    const genres$ = new BehaviorSubject<GenreEntity[]>([
      { id: '18', tmdbId: 18, name: 'Drame' },
      { id: '27', tmdbId: 27, name: 'Horreur' },
      { id: '878', tmdbId: 878, name: 'Science-Fiction' },
    ]);
    const logs$ = new BehaviorSubject<WatchLogEntity[]>([]);

    mockDemoService = {
      isDemoActive: signal(false),
      isBusy: signal(false),
      activateDemo: vi.fn().mockResolvedValue(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [StatsComponent],
      providers: [
        provideRouter([]),
        {
          provide: MovieRepository,
          useValue: {
            getAllMovies$: () => movies$.asObservable(),
            getAllMetadata$: () => metadata$.asObservable(),
            getAllGenres$: () => genres$.asObservable(),
          },
        },
        { provide: WatchLogRepository, useValue: { getAllLogs$: () => logs$.asObservable() } },
        {
          provide: MovieService,
          useValue: {
            isBackfillingMetadata: signal(false),
            backfillMissingMovieMetadata: vi.fn().mockResolvedValue(0),
            navigateToMovie: vi.fn(),
          },
        },
        { provide: TmdbApi, useValue: { getPosterUrl: () => null } },
        { provide: TmdbConfigService, useValue: { isConfigured: signal(false) } },
        { provide: DemoService, useValue: mockDemoService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StatsComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should render Gazette statistics, SVG decades chart, top genres and exigence section', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(component).toBeTruthy();
    expect(el.textContent).toContain('L’Observatoire du Registre');
    expect(el.querySelector('[data-testid="stat-card-owned"]')?.textContent).toContain('3');
    expect(el.querySelector('[data-testid="stat-card-watched"]')?.textContent).toContain('2');
    expect(el.querySelector('[data-testid="stat-card-completion"]')?.textContent).toContain('67%');
    expect(el.querySelector('[data-testid="decades-chart-section"] svg')).toBeTruthy();
    expect(el.querySelector('[data-testid="top-genres-section"]')?.textContent).toContain('Science-Fiction');
    expect(el.querySelector('[data-testid="exigence-section"]')?.textContent).toContain('2001 : L’Odyssée de l’espace');
  });

  it('should render empty state with Demo CTA when fewer than 3 movies exist', async () => {
    movies$.next(sampleMovies.slice(0, 1));
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const emptyState = el.querySelector('[data-testid="stats-empty-state"]');
    expect(emptyState).toBeTruthy();
    expect(emptyState?.textContent).toContain('1 / 3 FILMS');

    const demoBtn = el.querySelector('[data-testid="stats-demo-button"] button') as HTMLButtonElement;
    expect(demoBtn).toBeTruthy();
    demoBtn.click();
    expect(mockDemoService.activateDemo).toHaveBeenCalledTimes(1);
  });
});
