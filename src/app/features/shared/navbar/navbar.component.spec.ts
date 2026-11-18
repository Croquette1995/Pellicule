import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AppSyncStatus, AuthService } from '@services/authService';
import { AppDb } from '@services/database-service';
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

  beforeEach(async () => {
    isLoggedInSig = signal(false);
    userEmailSig = signal<string | null>(null);
    syncStatusSig = signal<AppSyncStatus>('initial');
    isSyncingSig = signal(false);
    lastSyncedAtSig = signal<Date | null>(null);
    syncErrorSig = signal<string | null>(null);
    licenseStatusSig = signal<'ok' | 'expired' | 'deactivated'>('ok');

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

    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [
        provideRouter([{ path: 'films', component: NavbarComponent }]),
        { provide: AppDb, useValue: mockAppDb },
        { provide: AuthService, useValue: mockAuthService },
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

  it('should toggle navbar collapse state', () => {
    const initialState = component.isNavbarCollapsed();
    component.toggleNavbar();
    expect(component.isNavbarCollapsed()).toBe(!initialState);
  });

  it('should display sync status pill for local, syncing, connected, offline and error states', () => {
    const pill = () =>
      (fixture.nativeElement as HTMLElement).querySelector('[data-testid="sync-status-pill"]');

    expect(pill()?.textContent).toContain('Archive locale');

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
    expect(dropdown?.textContent).toContain('Archive locale');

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
});
