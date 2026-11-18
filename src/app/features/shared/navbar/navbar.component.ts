import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  Signal,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '@services/authService';
import { AppDb } from '@services/database-service';
import { DemoService } from '@services/demo.service';
import { PlatformService } from '@services/platform';
import { liveQuery } from 'dexie';
import { filter } from 'rxjs';
import { SafeAreaDirective } from '../../../ui';
import { AuthComponent } from '../../auth/auth';

export interface SyncIndicatorView {
  label: string;
  title: string;
  pillClass: string;
  dotClass: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, AuthComponent, DatePipe, SafeAreaDirective],
  templateUrl: './navbar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent {
  private readonly dbService = inject(AppDb);
  protected readonly auth = inject(AuthService);
  protected readonly demo = inject(DemoService);
  protected readonly platformService = inject(PlatformService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly headerRef = viewChild<ElementRef<HTMLElement>>('headerRef');
  private readonly userMenuContainer = viewChild<ElementRef<HTMLElement>>('userMenuContainer');

  readonly isNavbarCollapsed = signal(false);
  readonly isUserMenuOpen = signal(false);

  protected readonly unresolvedMovieNotification: Signal<number> = toSignal(
    liveQuery(() => this.dbService.unresolvedMovies.count()),
    { initialValue: 0 }
  );

  protected readonly syncIndicator = computed<SyncIndicatorView>(() => {
    const status = this.auth.syncStatus();
    const syncing = this.auth.isSyncing();
    const loggedIn = this.auth.isLoggedIn();
    const error = this.auth.syncError();
    const license = this.auth.licenseStatus();

    if (license !== 'ok') {
      return {
        label: 'Licence expirée',
        title: 'Licence Dexie Cloud expirée ou désactivée — la synchronisation est suspendue',
        pillClass: 'border-red-900/60 bg-red-900/10 text-red-900',
        dotClass: 'bg-red-700',
      };
    }

    if (syncing) {
      return {
        label: 'Synchro...',
        title: 'Synchronisation avec le registre cloud en cours',
        pillClass: 'border-riso-rust/60 bg-riso-rust/15 text-riso-clay',
        dotClass: 'bg-riso-rust animate-pulse',
      };
    }

    if (status === 'offline') {
      return {
        label: 'Hors-ligne',
        title: 'Appareil hors-ligne — cliquez sur Synchroniser pour retenter',
        pillClass: 'border-dashed border-riso-muted bg-riso-sand/60 text-riso-muted',
        dotClass: 'bg-riso-muted',
      };
    }

    if (status === 'error') {
      return {
        label: 'Erreur',
        title: error ? `Erreur de synchronisation : ${error}` : 'Erreur de synchronisation',
        pillClass: 'border-red-900/60 bg-red-900/10 text-red-900',
        dotClass: 'bg-red-700',
      };
    }

    if (!loggedIn) {
      return {
        label: 'Archive locale',
        title: 'Mode local — connectez-vous pour synchroniser vos données',
        pillClass: 'border-riso-ink/40 bg-riso-sand/70 text-riso-muted',
        dotClass: 'bg-riso-muted',
      };
    }

    if (status === 'connected') {
      return {
        label: 'Synchronisé',
        title: 'Registre connecté et synchronisé',
        pillClass: 'border-emerald-800/50 bg-emerald-900/10 text-emerald-900',
        dotClass: 'bg-emerald-700',
      };
    }

    return {
      label: 'En veille',
      title: 'Connexion cloud en attente',
      pillClass: 'border-riso-ink/40 bg-riso-sand/70 text-riso-ink/80',
      dotClass: 'bg-amber-600',
    };
  });

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => {
        this.isUserMenuOpen.set(false);
      });

    afterNextRender(() => {
      const headerEl = this.headerRef()?.nativeElement;
      if (!headerEl || typeof ResizeObserver === 'undefined') {
        return;
      }

      const syncHeaderHeight = (): void => {
        const height = headerEl.getBoundingClientRect().height;
        if (height > 0) {
          document.documentElement.style.setProperty(
            '--app-header-height',
            `${Math.ceil(height)}px`
          );
        }
      };

      syncHeaderHeight();
      const observer = new ResizeObserver(syncHeaderHeight);
      observer.observe(headerEl);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.isUserMenuOpen()) {
      return;
    }
    const container = this.userMenuContainer()?.nativeElement;
    const target = event.target as Node | null;
    if (container && target && !container.contains(target)) {
      this.isUserMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isUserMenuOpen()) {
      this.isUserMenuOpen.set(false);
    }
  }

  toggleNavbar(): void {
    this.isNavbarCollapsed.update((collapsed) => !collapsed);
  }

  toggleUserMenu(): void {
    this.isUserMenuOpen.update((open) => !open);
  }

  onForceSync(): void {
    void this.auth.forceSync();
  }

  onLogin(): void {
    this.isUserMenuOpen.set(false);
    void this.auth.startLogin();
  }

  onLogout(): void {
    this.isUserMenuOpen.set(false);
    void this.auth.logout();
  }

  onActivateDemo(): void {
    this.isUserMenuOpen.set(false);
    void this.demo.activateDemo();
  }

  onResetDemo(): void {
    this.isUserMenuOpen.set(false);
    void this.demo.resetDemo();
  }

  onSimulateDemoScan(): void {
    this.isUserMenuOpen.set(false);
    void this.demo.simulateLocalScan();
  }

  onExitDemo(): void {
    this.isUserMenuOpen.set(false);
    void this.demo.exitDemo();
  }
}
