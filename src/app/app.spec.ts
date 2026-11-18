import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { App } from './app';
import { MovieService } from './services/movie';
import { AppDb } from './services/database-service';
import { AuthService } from './services/authService';

describe('App', () => {
  beforeEach(async () => {
    const mockMovieService = {
      isScanning: vi.fn().mockReturnValue(false),
      scanProgress: vi.fn().mockReturnValue({ current: 0, total: 0, percentage: 0 }),
    };

    const mockAppDb = {
      unresolvedMovies: { count: vi.fn().mockResolvedValue(0) },
      cloud: {
        currentUser: of({ isLoggedIn: false }),
        userInteraction: of(undefined),
        syncState: of(undefined),
        persistedSyncState: of(undefined),
      },
    };

    const mockAuthService = {
      ui: signal(undefined),
      isLoggedIn: signal(false),
      userEmail: signal<string | null>(null),
      syncStatus: signal('initial' as const),
      isSyncing: signal(false),
      lastSyncedAt: signal<Date | null>(null),
      syncError: signal<string | null>(null),
      licenseStatus: signal<'ok' | 'expired' | 'deactivated'>('ok'),
      startLogin: vi.fn(),
      logout: vi.fn(),
      forceSync: vi.fn(),
      submit: vi.fn(),
      cancel: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        { provide: MovieService, useValue: mockMovieService },
        { provide: AppDb, useValue: mockAppDb },
        { provide: AuthService, useValue: mockAuthService },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render layout shell with navbar, main outlet, and toast', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-navbar')).toBeTruthy();
    expect(compiled.querySelector('main router-outlet')).toBeTruthy();
    expect(compiled.querySelector('ui-toast')).toBeTruthy();
  });
});
