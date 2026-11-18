import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AppDb } from '@services/database-service';
import { ToastService } from '@services/toast.service';
import { DXCUserInteraction, SyncState, UserLogin } from 'dexie-cloud-addon';
import { from, fromEvent } from 'rxjs';

export type AppSyncStatus = SyncState['status'] | 'initial';
export const DEMO_USER_EMAIL = 'demo@demo.local';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly db = inject(AppDb);
  private readonly toast = inject(ToastService);

  private readonly browserOffline = signal(false);
  private readonly networkReachable = signal<boolean | null>(null);
  private readonly isManualSyncing = signal(false);

  readonly ui = toSignal<DXCUserInteraction | undefined>(
    from(this.db.cloud.userInteraction),
    { initialValue: undefined }
  );

  readonly currentUser = toSignal<UserLogin | undefined>(
    from(this.db.cloud.currentUser),
    { initialValue: undefined }
  );

  readonly syncState = toSignal<SyncState | undefined>(
    from(this.db.cloud.syncState),
    { initialValue: undefined }
  );

  readonly persistedSyncState = toSignal(
    from(this.db.cloud.persistedSyncState),
    { initialValue: undefined }
  );

  readonly isLoggedIn = computed(() => Boolean(this.currentUser()?.isLoggedIn));
  readonly userEmail = computed(() => this.currentUser()?.email ?? null);
  readonly isDemoUser = computed(
    () => this.isLoggedIn() && this.userEmail() === DEMO_USER_EMAIL
  );

  readonly licenseStatus = computed<'ok' | 'expired' | 'deactivated'>(
    () => this.syncState()?.license ?? this.currentUser()?.license?.status ?? 'ok'
  );

  readonly syncStatus = computed<AppSyncStatus>(() => {
    if (this.browserOffline()) {
      return 'offline';
    }
    const state = this.syncState();
    if (!state) {
      return 'initial';
    }
    if (state.phase === 'error') {
      return 'error';
    }
    if (state.status === 'offline') {
      if (this.licenseStatus() !== 'ok') {
        return 'offline';
      }
      if (
        this.networkReachable() === true ||
        state.phase === 'in-sync' ||
        state.phase === 'pushing' ||
        state.phase === 'pulling'
      ) {
        return state.phase === 'pushing' || state.phase === 'pulling' ? 'connecting' : 'connected';
      }
      return 'offline';
    }
    return state.status;
  });

  readonly isSyncing = computed(() => {
    if (this.isManualSyncing()) {
      return true;
    }
    const state = this.syncState();
    return (
      state?.phase === 'pushing' ||
      state?.phase === 'pulling' ||
      state?.status === 'connecting'
    );
  });

  readonly lastSyncedAt = computed<Date | null>(
    () => this.persistedSyncState()?.timestamp ?? null
  );

  readonly syncError = computed<string | null>(() => {
    const state = this.syncState();
    if (state?.error) {
      return state.error.message;
    }
    return this.persistedSyncState()?.error ?? null;
  });

  constructor() {
    if (typeof window !== 'undefined') {
      fromEvent(window, 'offline')
        .pipe(takeUntilDestroyed())
        .subscribe(() => {
          this.browserOffline.set(true);
          this.networkReachable.set(false);
        });

      fromEvent(window, 'online')
        .pipe(takeUntilDestroyed())
        .subscribe(() => {
          this.browserOffline.set(false);
          this.networkReachable.set(true);
        });
    }

    if (this.db.cloud.events?.syncComplete) {
      from(this.db.cloud.events.syncComplete)
        .pipe(takeUntilDestroyed())
        .subscribe(() => {
          this.markNetworkHealthy();
        });
    }
  }

  submit(params: Record<string, string>): void {
    this.ui()?.onSubmit(params);
  }

  cancel(): void {
    this.ui()?.onCancel();
  }

  async startLogin(): Promise<void> {
    const wasLoggedIn = this.isLoggedIn();
    try {
      await this.db.cloud.login();
      if (!wasLoggedIn && this.isLoggedIn()) {
        this.markNetworkHealthy();
        this.toast.show(
          'Connexion établie',
          'Votre archive locale est conservée et synchronisée avec le cloud.',
          "SAUF-CONDUIT D'ARCHIVAGE",
          'success'
        );
      }
    } catch (e: unknown) {
      if (!this.isUserAbort(e)) {
        console.error('login error:', e);
        this.toast.show(
          'Échec de la connexion',
          this.extractErrorMessage(e, "Impossible de finaliser l'authentification."),
          "SAUF-CONDUIT D'ARCHIVAGE",
          'error'
        );
      }
    }
  }

  async loginAsDemo(): Promise<boolean> {
    if (this.isLoggedIn() && !this.isDemoUser()) {
      this.toast.show(
        'Session personnelle active',
        'Déconnectez-vous de votre compte avant de lancer le mode démo.',
        'MODE DÉMO',
        'info'
      );
      return false;
    }

    if (this.isDemoUser()) {
      return true;
    }

    try {
      await this.db.cloud.login({
        grant_type: 'demo',
        email: DEMO_USER_EMAIL,
      });
      if (typeof this.db.open === 'function' && !this.db.isOpen?.()) {
        await this.db.open();
      }
      await this.db.cloud.sync({ purpose: 'pull', wait: true });
      this.markNetworkHealthy();
      return this.isDemoUser();
    } catch (e: unknown) {
      if (!this.isUserAbort(e)) {
        console.error('demo login error:', e);
        this.toast.show(
          'Échec du mode démo',
          this.extractErrorMessage(e, 'Impossible de connecter le compte démo Dexie Cloud.'),
          'MODE DÉMO',
          'error'
        );
      }
      return false;
    }
  }

  async syncDemoState(purpose: 'push' | 'pull' = 'push'): Promise<void> {
    if (!this.isDemoUser()) {
      return;
    }
    try {
      await this.db.cloud.sync({ purpose, wait: true });
      this.markNetworkHealthy();
    } catch (e: unknown) {
      console.warn('demo sync warning:', e);
    }
  }

  async forceSync(): Promise<void> {
    if (!this.isLoggedIn()) {
      this.toast.show(
        'Archive locale uniquement',
        'Connectez-vous pour synchroniser votre bibliothèque avec le cloud.',
        'SYNCHRONISATION',
        'info'
      );
      return;
    }

    this.isManualSyncing.set(true);
    try {
      if (typeof this.db.open === 'function' && !this.db.isOpen?.()) {
        await this.db.open();
      }
      await this.db.cloud.sync({ purpose: 'pull', wait: true });
      this.markNetworkHealthy();
      this.toast.show(
        'Bibliothèque synchronisée',
        'Vos archives locales et distantes sont à jour.',
        'SYNCHRONISATION',
        'success'
      );
    } catch (e: unknown) {
      console.error('sync error:', e);
      if (this.isNetworkError(e)) {
        this.networkReachable.set(false);
      }
      this.toast.show(
        'Échec de synchronisation',
        this.extractErrorMessage(e, 'Une erreur est survenue lors de la synchronisation.'),
        'SYNCHRONISATION',
        'error'
      );
    } finally {
      this.isManualSyncing.set(false);
    }
  }

  async logout(options?: { force?: boolean }): Promise<void> {
    try {
      if (options?.force) {
        await this.db.cloud.logout({ force: true });
      } else {
        await this.db.cloud.logout();
      }
      this.toast.show(
        'Session fermée',
        "Vous consultez désormais l'archive locale.",
        "SAUF-CONDUIT D'ARCHIVAGE",
        'info'
      );
    } catch (e: unknown) {
      if (!this.isUserAbort(e)) {
        console.error('logout error:', e);
        this.toast.show(
          'Erreur de déconnexion',
          this.extractErrorMessage(e, 'Impossible de fermer la session.'),
          "SAUF-CONDUIT D'ARCHIVAGE",
          'error'
        );
      }
    }
  }

  private markNetworkHealthy(): void {
    this.browserOffline.set(false);
    this.networkReachable.set(true);
    if (
      this.syncState()?.status === 'offline' &&
      this.licenseStatus() === 'ok' &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(new Event('online'));
    }
  }

  private isNetworkError(err: unknown): boolean {
    if (!(err instanceof Error)) {
      return false;
    }
    const msg = err.message.toLowerCase();
    return (
      err.name === 'TypeError' ||
      msg.includes('network') ||
      msg.includes('fetch') ||
      msg.includes('offline')
    );
  }

  private isUserAbort(err: unknown): boolean {
    if (!(err instanceof Error)) {
      return false;
    }
    return (
      err.name === 'AbortError' ||
      err.message.toLowerCase().includes('cancelled logout') ||
      err.message.toLowerCase().includes('user cancelled')
    );
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof Error && err.message) {
      return err.message;
    }
    return fallback;
  }
}
