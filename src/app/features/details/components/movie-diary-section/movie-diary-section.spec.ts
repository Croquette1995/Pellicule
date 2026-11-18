import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { WatchLogEntity } from '@models/entities/watch-log.entity';
import { MovieService } from '@services/movie';
import { ToastService } from '@services/toast.service';
import { MovieDiarySectionComponent } from './movie-diary-section';

describe('MovieDiarySectionComponent', () => {
  let component: MovieDiarySectionComponent;
  let fixture: ComponentFixture<MovieDiarySectionComponent>;
  let mockMovieService: {
    addWatchLog: ReturnType<typeof vi.fn>;
    updateWatchLog: ReturnType<typeof vi.fn>;
    deleteWatchLog: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockMovieService = {
      addWatchLog: vi.fn().mockResolvedValue({ id: 'new-log' }),
      updateWatchLog: vi.fn().mockResolvedValue(undefined),
      deleteWatchLog: vi.fn().mockResolvedValue(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [MovieDiarySectionComponent],
      providers: [
        { provide: MovieService, useValue: mockMovieService },
        ToastService,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MovieDiarySectionComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('tmdbId', 550);
    fixture.componentRef.setInput('movieTitle', 'Fight Club');
    fixture.componentRef.setInput('logs', []);
    await fixture.whenStable();
  });

  it('should render empty state and open modal on button click', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Aucune séance consignée');

    const btn = el.querySelector(
      '[data-testid="log-watch-button"] button'
    ) as HTMLButtonElement;
    btn.click();
    fixture.detectChanges();

    expect(component.isModalOpen()).toBe(true);
  });

  it('should render watch log cards and support add/delete actions', async () => {
    const logs: WatchLogEntity[] = [
      {
        id: 'log-1',
        tmdbId: 550,
        watchedAt: '2026-11-18',
        rating: 9,
        review: 'Toujours aussi percutant.',
        favoriteQuote: 'Première règle.',
        context: 'cinema',
        isRewatch: true,
        createdAt: new Date(),
      },
    ];
    fixture.componentRef.setInput('logs', logs);
    await fixture.whenStable();

    const cards = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '[data-testid="watch-log-card"]'
    );
    expect(cards.length).toBe(1);
    expect(cards[0].textContent).toContain('Toujours aussi percutant.');
    expect(cards[0].textContent).toContain('REWATCH');

    await component.onModalSubmit({
      watchedAt: '2026-11-19',
      context: 'home',
      isRewatch: true,
      rating: 10,
      review: 'Revue nocturne',
      favoriteQuote: '',
    });
    expect(mockMovieService.addWatchLog).toHaveBeenCalledWith(
      expect.objectContaining({ tmdbId: 550, watchedAt: '2026-11-19' })
    );

    component.requestDelete(logs[0]);
    await component.confirmDelete();
    expect(mockMovieService.deleteWatchLog).toHaveBeenCalledWith('log-1');
  });
});
