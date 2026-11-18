import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { BreadcrumbComponent } from './features/shared/breadcrumb/breadcrumb.component';
import { MovieService } from './services/movie';
import { App as CapacitorApp, BackButtonListenerEvent } from '@capacitor/app';
import { NavbarComponent } from './features/shared/navbar/navbar.component';
import {PlatformService} from './services/platform';
import {BottomDockComponent} from './features/shared/bottom-dock/bottom-dock';
import { ToastComponent } from './ui/toast/toast.component';
import { SafeAreaDirective } from './ui/safe-area/safe-area.directive';
import { DemoService } from './services/demo.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, BottomDockComponent, ToastComponent, SafeAreaDirective],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './app.scss'
})
export class App implements OnInit {
  protected readonly title = signal('test-angular');
  protected movieService = inject(MovieService);
  protected demoService = inject(DemoService);
  private router = inject(Router);
  protected platformService = inject(PlatformService);



  ngOnInit() {
    this.setupBackButton();
    //this.movieService.WIPE_EVERYTHING_CLOUD();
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
