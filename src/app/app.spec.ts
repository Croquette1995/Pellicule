import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { App } from './app';
import { MovieService } from './services/movie';
import { AppDb } from './services/database-service';
import { AuthService } from './services/authService';
import { DemoService } from './services/demo.service';
import { PlatformService } from './services/platform';

describe('App', () => {
  let isDemoActiveSig: ReturnType<typeof signal<boolean>>;
  let mockDemoService: {
    isDemoActive: ReturnType<typeof signal<boolean>>;
    isBusy: ReturnType<typeof signal<boolean>>;
    simulateLocalScan: ReturnType<typeof vi.fn>;
    resetDemo: ReturnType<typeof vi.fn>;
    exitDemo: ReturnType<typeof vi.fn>;
  };

  let mockPlatformService: {
    platform: 'web' | 'android' | 'ios';
    isNative: boolean;
    isIos: boolean;
    isAndroid: boolean;
  };

  beforeEach(async () => {
    mockPlatformService = {
      platform: 'web',
      isNative: false,
      isIos: false,
      isAndroid: false,
    };
    isDemoActiveSig = signal(false);
    mockDemoService = {
      isDemoActive: isDemoActiveSig,
      isBusy: signal(false),
      simulateLocalScan: vi.fn(),
      resetDemo: vi.fn(),
      exitDemo: vi.fn(),
    };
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
        { provide: DemoService, useValue: mockDemoService },
        { provide: PlatformService, useValue: mockPlatformService },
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
    expect(compiled.querySelector('[data-testid="demo-banner"]')).toBeNull();
  });

  it('should display demo banner with actions when demo mode is active', async () => {
    isDemoActiveSig.set(true);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const banner = compiled.querySelector('[data-testid="demo-banner"]');
    expect(banner).toBeTruthy();
    expect(banner?.textContent).toContain('ÉDITION DÉMO');
  });

  it('should hide bottom dock and keep desktop main padding in Web mode', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('app-bottom-dock')).toBeNull();
    expect(compiled.querySelector('app-navbar nav')).toBeTruthy();

    const main = compiled.querySelector('main') as HTMLElement;
    expect(main.style.paddingBottom).toBe('');
    const innerWrapper = main.firstElementChild as HTMLElement;
    expect(innerWrapper.className).toContain('md:p-8');
  });

  it('should show bottom dock, hide navbar nav links and reserve dock bottom safe-area in Native mode', async () => {
    mockPlatformService.platform = 'android';
    mockPlatformService.isNative = true;
    mockPlatformService.isAndroid = true;

    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('app-bottom-dock')).toBeTruthy();
    expect(compiled.querySelector('app-navbar nav')).toBeNull();

    const main = compiled.querySelector('main') as HTMLElement;
    expect(main.style.paddingBottom).toBe('calc(var(--sab, 0px) + 5.25rem)');
  });
});
