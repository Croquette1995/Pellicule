import { Component, inject } from '@angular/core';
import { AuthService } from '@services/authService';

@Component({
  selector: 'app-auth',
  standalone: true,
  templateUrl: './auth.html'
})
export class AuthComponent {
  protected auth = inject(AuthService);
  params: { [key: string]: string } = {};

  objectEntries(obj: Record<string, any>): [string, any][] {
    return Object.entries(obj);
  }
}
