import {Component, inject, Signal, signal, ChangeDetectionStrategy} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {AppDb} from '@services/database-service';
import {toSignal} from '@angular/core/rxjs-interop';
import {liveQuery} from 'dexie';
import {AuthComponent} from '../../auth/auth';
import {AuthService} from '@services/authService';
import {from} from 'rxjs';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, AuthComponent],
  templateUrl: './navbar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent {
  protected dbService = inject(AppDb);
  protected auth = inject(AuthService);

  isNavbarCollapsed = signal(false);
  isUserMenuOpen = signal(false);

  protected unresolvedMovieNotification : Signal<number> = toSignal(
    liveQuery(() => this.dbService.unresolvedMovies.count()), {
      initialValue: 0
    })

  toggleNavbar() {
    this.isNavbarCollapsed.update(collapsed => !collapsed);
  }

  toggleUserMenu() {
    this.isUserMenuOpen.update(open => !open);
  }

  user = toSignal(from(this.dbService.cloud.currentUser), {
    initialValue: null
  });
}
