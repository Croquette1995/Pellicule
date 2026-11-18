import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { MovieStatus } from './movie-status';
import { MovieService } from '@services/movie';
import { ToastService } from '@services/toast.service';
import { UserMetadata } from '@models/entities/user-metadata';

describe('MovieStatus', () => {
  let component: MovieStatus;
  let fixture: ComponentFixture<MovieStatus>;
  let mockMovieService: {
    toggleOwned: ReturnType<typeof vi.fn>;
    toggleWatched: ReturnType<typeof vi.fn>;
  };
  let mockToastService: {
    show: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockMovieService = {
      toggleOwned: vi.fn().mockResolvedValue(undefined),
      toggleWatched: vi.fn().mockResolvedValue(undefined),
    };

    mockToastService = {
      show: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [MovieStatus],
      providers: [
        { provide: MovieService, useValue: mockMovieService },
        { provide: ToastService, useValue: mockToastService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MovieStatus);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('meta', null);
    fixture.componentRef.setInput('tmdbId', 123);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call toggleWatched and show toast when clicking "Marquer comme vu"', async () => {
    const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    const watchedBtn = buttons[1];

    expect(watchedBtn.textContent).toContain('Marquer comme vu');
    watchedBtn.click();
    await fixture.whenStable();

    expect(mockMovieService.toggleWatched).toHaveBeenCalledTimes(1);
    expect(mockMovieService.toggleWatched).toHaveBeenCalledWith(123);
    expect(mockToastService.show).toHaveBeenCalledWith(
      'Visionné en salle',
      'Ce film a bien été marqué comme vu.',
      'PROJECTION'
    );
  });

  it('should call toggleOwned and show toast when clicking "Ajouter à la collection"', async () => {
    const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    const ownedBtn = buttons[0];

    expect(ownedBtn.textContent).toContain('Ajouter à la collection');
    ownedBtn.click();
    await fixture.whenStable();

    expect(mockMovieService.toggleOwned).toHaveBeenCalledTimes(1);
    expect(mockMovieService.toggleOwned).toHaveBeenCalledWith(123);
    expect(mockToastService.show).toHaveBeenCalledWith(
      'Ajouté au rayon',
      'Ce film a été ajouté à votre collection.',
      'REGISTRE FILMS'
    );
  });

  it('should update view under OnPush when meta signal changes', async () => {
    const watchedMeta: UserMetadata = {
      id: 'u1',
      tmdbId: 123,
      isOwned: true,
      isWatched: true,
      personalRating: null,
      addedAt: new Date(),
    };
    fixture.componentRef.setInput('meta', watchedMeta);
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('En rayon (Possédé)');
    expect(text).toContain('Visionné en salle');
  });

  it('should prevent concurrent clicks while pending and show error toast on failure', async () => {
    let rejectToggle!: (err: Error) => void;
    mockMovieService.toggleWatched.mockReturnValue(
      new Promise<void>((_, reject) => {
        rejectToggle = reject;
      })
    );

    const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    buttons[1].click();
    fixture.detectChanges();

    expect(component.pendingAction()).toBe('watched');
    expect(buttons[0].disabled).toBe(true);
    expect(buttons[1].disabled).toBe(true);

    // A second click while pending should be ignored
    await component.onToggleWatched();
    expect(mockMovieService.toggleWatched).toHaveBeenCalledTimes(1);

    rejectToggle(new Error('Network error'));
    await fixture.whenStable();

    expect(component.pendingAction()).toBeNull();
    expect(mockToastService.show).toHaveBeenCalledWith(
      'Erreur',
      'Impossible de mettre à jour le statut de visionnage.',
      'PROJECTION',
      'error'
    );
  });
});
