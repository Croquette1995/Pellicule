import { Injectable, inject, signal } from '@angular/core';
import { AppDb } from '@services/database-service';
import { DXCUserInteraction } from 'dexie-cloud-addon';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private db = inject(AppDb);

  ui = signal<DXCUserInteraction | undefined>(undefined);
  private isLoggingOut = false;

  constructor() {
    this.db.cloud.userInteraction.subscribe(interaction => {
      console.log('userInteraction:', interaction);

      if (this.isLoggingOut && interaction) {
        this.isLoggingOut = false;
        interaction.onCancel();
        return;
      }

      this.ui.set(interaction); // undefined = fermer, truthy = afficher
    });
  }

  submit(params: { [key: string]: string }) {
    this.ui()?.onSubmit(params);
  }

  cancel() {
    this.ui()?.onCancel();
  }

  startLogin() {
    this.db.cloud.login().catch(e => console.error('login error:', e));
  }

  async logout() {
    this.isLoggingOut = true;
    try {
      await this.db.cloud.logout({ force: true });
    } catch (e) {
      console.error('logout error:', e);
    } finally {
      this.isLoggingOut = false;
    }
  }
}
