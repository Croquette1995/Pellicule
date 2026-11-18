import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AppSyncStatus, AuthService } from '@services/authService';
import { AppDb } from '@services/database-service';
import { DemoService } from '@services/demo.service';
import { PlatformService } from '@services/platform';
import { DXCUserInteraction } from 'dexie-cloud-addon';
import { vi } from 'vitest';
import { NavbarComponent } from './navbar.component';

describe('NavbarComponent', () => {
  let component: NavbarComponent;
  let fixture: ComponentFixture<NavbarComponent>;
  let router: Router;

  let isLoggedInSig: ReturnType<typeof signal<boolean>>;
  let userEmailSig: ReturnType<typeof signal<string | null>>;
  let syncStatusSig: ReturnType<typeof signal<AppSyncStatus>>;
  let isSyncingSig: ReturnType<typeof signal<boolean>>;
  let lastSyncedAtSig: ReturnType<typeof signal<Date | null>>;
  let syncErrorSig: ReturnType<typeof signal<string | null>>;
  let licenseStatusSig: ReturnType<typeof signal<'ok' | 'expired' | 'deactivated'>>;
  let mockAuthService: {
    ui: ReturnType<typeof signal<DXCUserInteraction | undefined>>;
    isLoggedIn: ReturnType<typeof signal<boolean>>;
    userEmail: ReturnType<typeof signal<string | null>>;
    syncStatus: ReturnType<typeof signal<AppSyncStatus>>;
    isSyncing: ReturnType<typeof signal<boolean>>;
    lastSyncedAt: ReturnType<typeof signal<Date | null>>;
    syncError: ReturnType<typeof signal<string | null>>;
    licenseStatus: ReturnType<typeof signal<'ok' | 'expired' | 'deactivated'>>;
    startLogin: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
    forceSync: ReturnType<typeof vi.fn>;
    submit: ReturnType<typeof vi.fn>;
    cancel: ReturnType<typeof vi.fn>;
  };

  let isDemoActiveSig: ReturnType<typeof signal<boolean>>;
  let mockDemoService: {
    isDemoActive: ReturnType<typeof signal<boolean>>;
    isBusy: ReturnType<typeof signal<boolean>>;
    activateDemo: ReturnType<typeof vi.fn>;
    resetDemo: ReturnType<typeof vi.fn>;
    simulateLocalScan: ReturnType<typeof vi.fn>;
    exitDemo: ReturnType<typeof vi.fn>;
  };

  let mockPlatformService: {
    platform: 'web' | 'android' | 'ios';
    isNative: boolean;
    isIos: boolean;
    isAndroid: boolean;
  };

  beforeEach(async () => {
    isLoggedInSig = signal(false);
    userEmailSig = signal<string | null>(null);
    syncStatusSig = signal<AppSyncStatus>('initial');
    isSyncingSig = signal(false);
    lastSyncedAtSig = signal<Date | null>(null);
    syncErrorSig = signal<string | null>(null);
    licenseStatusSig = signal<'ok' | 'expired' | 'deactivated'>('ok');
    isDemoActiveSig = signal(false);

    mockDemoService = {
      isDemoActive: isDemoActiveSig,
      isBusy: signal(false),
      activateDemo: vi.fn(),
      resetDemo: vi.fn(),
      simulateLocalScan: vi.fn(),
      exitDemo: vi.fn(),
    };

    mockAuthService = {
      ui: signal<DXCUserInteraction | undefined>(undefined),
      isLoggedIn: isLoggedInSig,
      userEmail: userEmailSig,
      syncStatus: syncStatusSig,
      isSyncing: isSyncingSig,
      lastSyncedAt: lastSyncedAtSig,
      syncError: syncErrorSig,
      licenseStatus: licenseStatusSig,
      startLogin: vi.fn(),
      logout: vi.fn(),
      forceSync: vi.fn(),
      submit: vi.fn(),
      cancel: vi.fn(),
    };

    const mockAppDb = {
      unresolvedMovies: { count: vi.fn().mockResolvedValue(0) },
    };

    mockPlatformService = {
      platform: 'web',
      isNative: false,
      isIos: false,
      isAndroid: false,
    };

    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [
        provideRouter([{ path: 'films', component: NavbarComponent }]),
        { provide: AppDb, useValue: mockAppDb },
        { provide: AuthService, useValue: mockAuthService },
        { provide: DemoService, useValue: mockDemoService },
        { provide: PlatformService, useValue: mockPlatformService },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(NavbarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render Journal and Statistiques navigation links pointing to /diary and /stats', () => {
    const navText = (fixture.nativeElement as HTMLElement).querySelector('nav')?.textContent ?? '';
    const diaryLink = (fixture.nativeElement as HTMLElement).querySelector('nav a[href="/diary"]');
    const statsLink = (fixture.nativeElement as HTMLElement).querySelector('nav a[href="/stats"]');
    expect(navText).toContain('Journal');
    expect(diaryLink).toBeTruthy();
    expect(navText).toContain('Statistiques');
    expect(statsLink).toBeTruthy();
  });

  it('should toggle navbar collapse state', () => {
    const initialState = component.isNavbarCollapsed();
    component.toggleNavbar();
    expect(component.isNavbarCollapsed()).toBe(!initialState);
  });

  it('should display sync status pill for local, syncing, connected, offline and error states', () => {
    const pill = () =>
      (fixture.nativeElement as HTMLElement).querySelector('[data-testid="sync-status-pill"]');

    expect(pill()?.textContent).toContain('Mode local');

    isLoggedInSig.set(true);
    userEmailSig.set('demo@pellicule.fr');
    syncStatusSig.set('connected');
    fixture.detectChanges();
    expect(pill()?.textContent).toContain('Synchronisé');

    isSyncingSig.set(true);
    fixture.detectChanges();
    expect(pill()?.textContent).toContain('Synchro...');

    isSyncingSig.set(false);
    syncStatusSig.set('offline');
    fixture.detectChanges();
    expect(pill()?.textContent).toContain('Hors-ligne');

    syncStatusSig.set('error');
    syncErrorSig.set('Erreur réseau');
    fixture.detectChanges();
    expect(pill()?.textContent).toContain('Erreur');

    licenseStatusSig.set('expired');
    fixture.detectChanges();
    expect(pill()?.textContent).toContain('Licence expirée');
  });

  it('should keep forceSync button enabled when logged in even if status is offline', () => {
    isLoggedInSig.set(true);
    syncStatusSig.set('offline');
    component.toggleUserMenu();
    fixture.detectChanges();

    const syncBtn = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="force-sync-button"]'
    ) as HTMLButtonElement;
    expect(syncBtn.disabled).toBe(false);
    syncBtn.click();
    expect(mockAuthService.forceSync).toHaveBeenCalled();
  });

  it('should display user email, forceSync and auth actions in dropdown', () => {
    component.toggleUserMenu();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const dropdown = el.querySelector('[data-testid="user-menu-dropdown"]');
    expect(dropdown?.textContent).toContain('Bibliothèque locale');

    const syncBtn = el.querySelector('[data-testid="force-sync-button"]') as HTMLButtonElement;
    expect(syncBtn.disabled).toBe(true);
    expect(el.querySelector('[data-testid="login-button"]')).toBeTruthy();

    isLoggedInSig.set(true);
    userEmailSig.set('cine@pellicule.fr');
    syncStatusSig.set('connected');
    fixture.detectChanges();

    expect(dropdown?.textContent).toContain('cine@pellicule.fr');
    expect(syncBtn.disabled).toBe(false);
    syncBtn.click();
    expect(mockAuthService.forceSync).toHaveBeenCalled();

    const logoutBtn = el.querySelector('[data-testid="logout-button"]') as HTMLButtonElement;
    expect(logoutBtn).toBeTruthy();
    logoutBtn.click();
    expect(mockAuthService.logout).toHaveBeenCalled();
    expect(component.isUserMenuOpen()).toBe(false);
  });

  it('should close dropdown on outside click and on navigation', async () => {
    component.toggleUserMenu();
    fixture.detectChanges();
    expect(component.isUserMenuOpen()).toBe(true);

    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(component.isUserMenuOpen()).toBe(false);

    component.toggleUserMenu();
    fixture.detectChanges();
    expect(component.isUserMenuOpen()).toBe(true);

    await router.navigateByUrl('/films');
    fixture.detectChanges();
    expect(component.isUserMenuOpen()).toBe(false);
  });

  it('should expose 1-click demo activation when anonymous and demo controls when demo is active', () => {
    component.toggleUserMenu();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const activateBtn = el.querySelector('[data-testid="demo-activate-button"]') as HTMLButtonElement;
    expect(activateBtn).toBeTruthy();
    activateBtn.click();
    expect(mockDemoService.activateDemo).toHaveBeenCalled();

    isLoggedInSig.set(true);
    userEmailSig.set('demo@demo.local');
    isDemoActiveSig.set(true);
    component.toggleUserMenu();
    fixture.detectChanges();

    const scanBtn = el.querySelector('[data-testid="demo-scan-button"]') as HTMLButtonElement;
    const resetBtn = el.querySelector('[data-testid="demo-reset-button"]') as HTMLButtonElement;
    const exitBtn = el.querySelector('[data-testid="logout-button"]') as HTMLButtonElement;
    expect(scanBtn).toBeTruthy();
    expect(resetBtn).toBeTruthy();
    expect(exitBtn.textContent).toContain('Quitter la démo');

    scanBtn.click();
    expect(mockDemoService.simulateLocalScan).toHaveBeenCalled();

    component.toggleUserMenu();
    fixture.detectChanges();
    exitBtn.click();
    expect(mockDemoService.exitDemo).toHaveBeenCalled();
  });

  it('should hide primary <nav> links on native platforms while preserving brand, sync pill and user menu', () => {
    mockPlatformService.platform = 'android';
    mockPlatformService.isNative = true;
    mockPlatformService.isAndroid = true;

    const nativeFixture = TestBed.createComponent(NavbarComponent);
    nativeFixture.detectChanges();

    const el = nativeFixture.nativeElement as HTMLElement;
    expect(el.querySelector('nav')).toBeNull();
    expect(el.textContent).toContain('PELLICULE');
    expect(el.querySelector('[data-testid="sync-status-pill"]')).toBeTruthy();
    expect(el.querySelector('[data-testid="user-menu-button"]')).toBeTruthy();
  });

  it('should apply SafeAreaDirective paddings for top, left and right on header', () => {
    const header = (fixture.nativeElement as HTMLElement).querySelector('header') as HTMLElement;
    expect(header.style.paddingTop).toBe('calc(var(--sat, 0px) + 0.625rem)');
    expect(header.style.paddingLeft).toBe('calc(var(--sal, 0px) + 0.75rem)');
    expect(header.style.paddingRight).toBe('calc(var(--sar, 0px) + 0.75rem)');
  });
});
