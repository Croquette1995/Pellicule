import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterOutlet, RouterLinkWithHref, RouterLink, Router } from '@angular/router';
import { BreadcrumbComponent } from './features/shared/breadcrumb/breadcrumb.component';
import { MovieService } from './services/movie';
import { App as CapacitorApp, BackButtonListenerEvent } from '@capacitor/app';
import { NavbarComponent } from './features/shared/navbar/navbar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLinkWithHref, RouterLink, BreadcrumbComponent, NavbarComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  protected readonly title = signal('test-angular');
  protected movieService = inject(MovieService);
  private router = inject(Router);

  ngOnInit() {
    this.setupBackButton();
  }

  async setupBackButton() {
    await CapacitorApp.addListener('backButton', (data: BackButtonListenerEvent) => {
      const currentUrl = this.router.url;

      if (currentUrl === '/home' || currentUrl === '/') {
        CapacitorApp.exitApp();
      } else {
        window.history.back();
      }
    });
  }
}
