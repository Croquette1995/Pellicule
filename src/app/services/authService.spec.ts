import { TestBed } from '@angular/core/testing';
import { AppDb } from '@services/database-service';
import { ToastService } from '@services/toast.service';
import { DXCUserInteraction, SyncState, UserLogin } from 'dexie-cloud-addon';
import { BehaviorSubject, Subject } from 'rxjs';
import { vi } from 'vitest';
import { AuthService, DEMO_USER_EMAIL } from './authService';

describe('AuthService', () => {
  let service: AuthService;
  let userInteraction$: BehaviorSubject<DXCUserInteraction | undefined>;
  let currentUser$: BehaviorSubject<UserLogin>;
  let syncState$: BehaviorSubject<SyncState | undefined>;
  let persistedSyncState$: BehaviorSubject<{ timestamp?: Date; error?: string } | undefined>;
  let syncComplete$: Subject<void>;
  let mockCloud: {
    userInteraction: BehaviorSubject<DXCUserInteraction | undefined>;
    currentUser: BehaviorSubject<UserLogin>;
    syncState: BehaviorSubject<SyncState | undefined>;
    persistedSyncState: BehaviorSubject<{ timestamp?: Date; error?: string } | undefined>;
    events: { syncComplete: Subject<void> };
    login: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
    sync: ReturnType<typeof vi.fn>;
  };
  let mockDb: {
    cloud: typeof mockCloud;
    isOpen: ReturnType<typeof vi.fn>;
    open: ReturnType<typeof vi.fn>;
  };
  let mockToast: { show: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    userInteraction$ = new BehaviorSubject<DXCUserInteraction | undefined>(undefined);
    currentUser$ = new BehaviorSubject<UserLogin>({
      claims: {},
      lastLogin: new Date(0),
      isLoggedIn: false,
    });
    syncState$ = new BehaviorSubject<SyncState | undefined>(undefined);
    persistedSyncState$ = new BehaviorSubject<{ timestamp?: Date; error?: string } | undefined>(
      undefined
    );
    syncComplete$ = new Subject<void>();

    mockCloud = {
      userInteraction: userInteraction$,
      currentUser: currentUser$,
      syncState: syncState$,
      persistedSyncState: persistedSyncState$,
      events: { syncComplete: syncComplete$ },
      login: vi.fn().mockResolvedValue(undefined),
      logout: vi.fn().mockResolvedValue(undefined),
      sync: vi.fn().mockResolvedValue(undefined),
    };

    mockDb = {
      cloud: mockCloud,
      isOpen: vi.fn().mockReturnValue(true),
      open: vi.fn().mockResolvedValue(undefined),
    };

    mockToast = {
      show: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: AppDb, useValue: mockDb },
        { provide: ToastService, useValue: mockToast },
      ],
    });

    service = TestBed.inject(AuthService);
  });

  afterEach(() => {
    window.dispatchEvent(new Event('online'));
  });

  it('should expose default unauthenticated and initial sync state', () => {
    expect(service.isLoggedIn()).toBe(false);
    expect(service.userEmail()).toBeNull();
    expect(service.syncStatus()).toBe('initial');
    expect(service.isSyncing()).toBe(false);
    expect(service.lastSyncedAt()).toBeNull();
    expect(service.syncError()).toBeNull();
    expect(service.licenseStatus()).toBe('ok');
  });

  it('should reflect authenticated user details from currentUser', () => {
    currentUser$.next({
      userId: 'user-1',
      email: 'cinephile@pellicule.fr',
      claims: {},
      lastLogin: new Date(),
      isLoggedIn: true,
    });

    expect(service.isLoggedIn()).toBe(true);
    expect(service.userEmail()).toBe('cinephile@pellicule.fr');
  });

  it('should expose syncStatus, isSyncing, lastSyncedAt and syncError reactively', () => {
    const syncDate = new Date('2026-11-18T10:00:00Z');
    syncState$.next({ status: 'connected', phase: 'pushing' });
    expect(service.syncStatus()).toBe('connected');
    expect(service.isSyncing()).toBe(true);

    syncState$.next({ status: 'connected', phase: 'in-sync' });
    persistedSyncState$.next({ timestamp: syncDate });
    expect(service.isSyncing()).toBe(false);
    expect(service.lastSyncedAt()).toEqual(syncDate);

    syncState$.next({
      status: 'error',
      phase: 'error',
      error: new Error('Serveur injoignable'),
    });
    expect(service.syncStatus()).toBe('error');
    expect(service.syncError()).toBe('Serveur injoignable');

    syncState$.next({ status: 'offline', phase: 'offline' });
    expect(service.syncStatus()).toBe('offline');
  });

  it('should switch syncStatus to offline on browser offline event and recover on online', () => {
    syncState$.next({ status: 'connected', phase: 'in-sync' });
    expect(service.syncStatus()).toBe('connected');

    window.dispatchEvent(new Event('offline'));
    expect(service.syncStatus()).toBe('offline');

    window.dispatchEvent(new Event('online'));
    expect(service.syncStatus()).toBe('connected');
  });

  it('should recover from false-negative offline status when syncComplete fires or forceSync succeeds', async () => {
    currentUser$.next({
      userId: 'user-1',
      email: 'cinephile@pellicule.fr',
      claims: {},
      lastLogin: new Date(),
      isLoggedIn: true,
    });
    syncState$.next({ status: 'offline', phase: 'initial', license: 'ok' });
    expect(service.syncStatus()).toBe('offline');

    await service.forceSync();
    expect(mockCloud.sync).toHaveBeenCalledWith({ purpose: 'pull', wait: true });
    expect(service.syncStatus()).toBe('connected');

    syncState$.next({ status: 'offline', phase: 'offline', license: 'expired' });
    expect(service.licenseStatus()).toBe('expired');
    expect(service.syncStatus()).toBe('offline');
  });

  it('should mark syncStatus connected if syncComplete emits while dexie reports offline', () => {
    syncState$.next({ status: 'offline', phase: 'initial', license: 'ok' });
    expect(service.syncStatus()).toBe('offline');

    syncComplete$.next();
    expect(service.syncStatus()).toBe('connected');
  });

  it('should delegate submit and cancel to active userInteraction', () => {
    const onSubmit = vi.fn();
    const onCancel = vi.fn();

    userInteraction$.next({
      type: 'email',
      title: 'Enter email',
      alerts: [],
      fields: { email: { type: 'text', placeholder: 'Enter email' } },
      submitLabel: 'Submit',
      cancelLabel: 'Cancel',
      onSubmit,
      onCancel,
    });

    service.submit({ email: 'test@pellicule.fr' });
    expect(onSubmit).toHaveBeenCalledWith({ email: 'test@pellicule.fr' });

    service.cancel();
    expect(onCancel).toHaveBeenCalled();
  });

  it('should notify user when anonymous session logs in and preserves local archive', async () => {
    mockCloud.login.mockImplementation(async () => {
      currentUser$.next({
        userId: 'user-42',
        email: 'archive@pellicule.fr',
        claims: {},
        lastLogin: new Date(),
        isLoggedIn: true,
      });
    });

    await service.startLogin();

    expect(mockCloud.login).toHaveBeenCalled();
    expect(mockToast.show).toHaveBeenCalledWith(
      'Connexion établie',
      'Votre archive locale est conservée et synchronisée avec le cloud.',
      "SAUF-CONDUIT D'ARCHIVAGE",
      'success'
    );
  });

  it('should ignore AbortError when user cancels login', async () => {
    const abortErr = new Error('User cancelled');
    abortErr.name = 'AbortError';
    mockCloud.login.mockRejectedValueOnce(abortErr);

    await service.startLogin();

    expect(mockToast.show).not.toHaveBeenCalled();
  });

  it('should call db.cloud.sync with pull purpose in forceSync and show success or error toast', async () => {
    currentUser$.next({
      userId: 'user-1',
      email: 'cinephile@pellicule.fr',
      claims: {},
      lastLogin: new Date(),
      isLoggedIn: true,
    });
    syncState$.next({ status: 'connected', phase: 'in-sync' });

    await service.forceSync();
    expect(mockCloud.sync).toHaveBeenCalledWith({ purpose: 'pull', wait: true });
    expect(mockToast.show).toHaveBeenCalledWith(
      'Bibliothèque synchronisée',
      'Vos archives locales et distantes sont à jour.',
      'SYNCHRONISATION',
      'success'
    );

    mockCloud.sync.mockRejectedValueOnce(new Error('Timeout réseau'));
    await service.forceSync();
    expect(mockToast.show).toHaveBeenCalledWith(
      'Échec de synchronisation',
      'Timeout réseau',
      'SYNCHRONISATION',
      'error'
    );
  });

  it('should show info without calling sync when anonymous in forceSync', async () => {
    await service.forceSync();
    expect(mockCloud.sync).not.toHaveBeenCalled();
    expect(mockToast.show).toHaveBeenCalledWith(
      'Archive locale uniquement',
      expect.any(String),
      'SYNCHRONISATION',
      'info'
    );
  });

  it('should call db.cloud.logout without force:true and ignore logout cancellation', async () => {
    await service.logout();
    expect(mockCloud.logout).toHaveBeenCalledWith();
    expect(mockToast.show).toHaveBeenCalledWith(
      'Session fermée',
      "Vous consultez désormais l'archive locale.",
      "SAUF-CONDUIT D'ARCHIVAGE",
      'info'
    );

    mockToast.show.mockClear();
    mockCloud.logout.mockRejectedValueOnce(new Error('User cancelled logout due to unsynced changes'));
    await service.logout();
    expect(mockToast.show).not.toHaveBeenCalled();
  });

  it('should support loginAsDemo with grant_type demo and block overwrite of personal session', async () => {
    mockCloud.login.mockImplementationOnce(async () => {
      currentUser$.next({
        userId: DEMO_USER_EMAIL,
        email: DEMO_USER_EMAIL,
        claims: {},
        lastLogin: new Date(),
        isLoggedIn: true,
      });
    });

    const ok = await service.loginAsDemo();
    expect(ok).toBe(true);
    expect(service.isDemoUser()).toBe(true);
    expect(mockCloud.login).toHaveBeenCalledWith({
      grant_type: 'demo',
      email: DEMO_USER_EMAIL,
    });
    expect(mockCloud.sync).toHaveBeenCalledWith({ purpose: 'pull', wait: true });

    await service.logout({ force: true });
    expect(mockCloud.logout).toHaveBeenCalledWith({ force: true });

    currentUser$.next({
      userId: 'user-1',
      email: 'cinephile@pellicule.fr',
      claims: {},
      lastLogin: new Date(),
      isLoggedIn: true,
    });
    expect(service.isDemoUser()).toBe(false);

    mockCloud.login.mockClear();
    const blocked = await service.loginAsDemo();
    expect(blocked).toBe(false);
    expect(mockCloud.login).not.toHaveBeenCalled();
    expect(mockToast.show).toHaveBeenCalledWith(
      'Session personnelle active',
      expect.any(String),
      'MODE DÉMO',
      'info'
    );
  });
});
