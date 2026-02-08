import { Component, inject, signal, OnInit } from '@angular/core'; // Ajout de OnInit
import { RouterOutlet, RouterLinkWithHref, RouterLink, Router } from '@angular/router';
import { MovieService } from './services/movie';
import { BreadcrumbComponent } from './features/shared/breadcrumb/breadcrumb.component';

// --- LES IMPORTS MANQUANTS SONT ICI ---
import { App as CapacitorApp, BackButtonListenerEvent } from '@capacitor/app'; // --------------------------------------

@Component({
  selector: 'app-root',
  standalone: true, // Tu sembles être en standalone
  imports: [RouterOutlet, RouterLinkWithHref, RouterLink, BreadcrumbComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit { // Ajout de l'interface OnInit
  
  protected readonly title = signal('test-angular');
  protected movieService = inject(MovieService);
  private router = inject(Router); // Utilisation de inject() pour être cohérent avec ton code

  ngOnInit() {
    this.setupBackButton();
  }

  async setupBackButton() {
    // On écoute l'événement du bouton retour physique du téléphone
    await CapacitorApp.addListener('backButton', (data: BackButtonListenerEvent) => {
      
      const currentUrl = this.router.url;

      if (currentUrl === '/home' || currentUrl === '/') {
        CapacitorApp.exitApp();
      } else {
        // Navigation programmatique Angular (plus propre que window.history)
        window.history.back();
      }
    });
  }
}