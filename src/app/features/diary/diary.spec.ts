import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { vi } from 'vitest';
import { GenreEntity } from '@models/entities/genre.entity';
import { MovieEntity } from '@models/entities/movie.entity';
import { WatchLogEntity } from '@models/entities/watch-log.entity';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieService } from '@services/movie';
import { MovieRepository } from '../../repositories/movie.repository';
import { WatchLogRepository } from '../../repositories/watch-log.repository';
import { DiaryComponent } from './diary';

describe('DiaryComponent', () => {
  let component: DiaryComponent;
  let fixture: ComponentFixture<DiaryComponent>;
  let logs$: BehaviorSubject<WatchLogEntity[]>;

  beforeEach(async () => {
    logs$ = new BehaviorSubject<WatchLogEntity[]>([
      {
        id: 'log-1',
        tmdbId: 539,
        watchedAt: '2026-11-18',
        rating: 9,
        review: 'Grand classique hitchcockien.',
        favoriteQuote: 'Nous devenons tous un peu fous.',
        context: 'cinema',
        isRewatch: false,
        createdAt: new Date('2026-11-18T20:00:00Z'),
      },
    ]);

    const movies$ = new BehaviorSubject<MovieEntity[]>([
      {
        id: 'm1',
        tmdbId: 539,
        title: 'Psychose',
        poster_path: null,
        release_date: '1960-06-22',
        overview: '',
        votes: 8.4,
        genreIds: [27],
      },
    ]);

    const genres$ = new BehaviorSubject<GenreEntity[]>([
      { id: '27', tmdbId: 27, name: 'Horreur' },
    ]);

    await TestBed.configureTestingModule({
      imports: [DiaryComponent],
      providers: [
        provideRouter([]),
        { provide: WatchLogRepository, useValue: { getAllLogs$: () => logs$.asObservable() } },
        {
          provide: MovieRepository,
          useValue: {
            getAllMovies$: () => movies$.asObservable(),
            getAllGenres$: () => genres$.asObservable(),
          },
        },
        {
          provide: MovieService,
          useValue: {
            navigateToMovie: vi.fn(),
            updateWatchLog: vi.fn().mockResolvedValue(undefined),
            deleteWatchLog: vi.fn().mockResolvedValue(undefined),
          },
        },
        { provide: TmdbApi, useValue: { getPosterUrl: () => null } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DiaryComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should render monthly grouped diary entries with Gazette styling', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(component).toBeTruthy();
    expect(el.textContent).toContain('Le Journal de Visionnage');
    expect(el.querySelectorAll('[data-testid="diary-month-group"]').length).toBe(1);
    expect(el.querySelectorAll('[data-testid="diary-entry-card"]').length).toBe(1);
    expect(el.textContent).toContain('Psychose');
    expect(el.textContent).toContain('Grand classique hitchcockien.');
    expect(el.textContent).toContain('9.0 / 10');
    expect(el.textContent).toContain('En salle');
    expect(el.textContent).toContain('Rewatches uniquement');
  });

  it('should render empty state when there are no watch logs', async () => {
    logs$.next([]);
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Votre éphéméride est encore vierge');
  });
});
