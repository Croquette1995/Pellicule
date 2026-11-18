import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { AuthService } from '@services/authService';
import { DXCAlert, DXCInputField } from 'dexie-cloud-addon';
import { ButtonComponent, InputComponent, ModalComponent } from '../../ui';

export interface AuthFieldEntry {
  key: string;
  label: string;
  inputType: string;
  placeholder: string;
}

export interface AuthAlertEntry {
  type: DXCAlert['type'];
  text: string;
  cssClass: string;
}

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [ModalComponent, InputComponent, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth.html',
})
export class AuthComponent {
  protected readonly auth = inject(AuthService);

  readonly params = signal<Record<string, string>>({});
  readonly isSubmitting = signal(false);

  readonly fields = computed<AuthFieldEntry[]>(() => {
    const ui = this.auth.ui();
    if (!ui?.fields) {
      return [];
    }
    return Object.entries(ui.fields as Record<string, DXCInputField>).map(([key, field]) => ({
      key,
      label: this.resolveFieldLabel(key, field.label),
      inputType: field.type === 'otp' ? 'text' : field.type || 'text',
      placeholder: this.resolveFieldPlaceholder(key, field.placeholder),
    }));
  });

  readonly alerts = computed<AuthAlertEntry[]>(() => {
    const ui = this.auth.ui();
    if (!ui?.alerts?.length) {
      return [];
    }
    return ui.alerts.map((alert) => ({
      type: alert.type,
      text: this.formatAlertText(alert),
      cssClass: this.alertCssClass(alert.type),
    }));
  });

  readonly resolvedTitle = computed(() => {
    const ui = this.auth.ui();
    if (!ui) {
      return '';
    }
    switch (ui.title) {
      case 'Enter email':
        return 'Identification du registre';
      case 'Enter OTP':
        return 'Code de vérification';
      case 'Confirm Logout':
        return 'Confirmer la déconnexion';
      default:
        return ui.title;
    }
  });

  readonly submitLabel = computed(() => {
    const ui = this.auth.ui();
    if (!ui) {
      return 'Valider';
    }
    switch (ui.submitLabel) {
      case 'Submit':
        return ui.type === 'email' ? 'Recevoir le code' : 'Valider';
      case 'Confirm logout':
        return 'Confirmer la déconnexion';
      case 'OK':
        return 'Compris';
      default:
        return ui.submitLabel || 'Valider';
    }
  });

  readonly canCancel = computed(() => {
    const ui = this.auth.ui();
    return Boolean(ui && ui.cancelLabel !== null && ui.cancelLabel !== undefined);
  });

  readonly cancelLabel = computed(() => {
    const label = this.auth.ui()?.cancelLabel;
    if (!label || label === 'Cancel') {
      return 'Annuler';
    }
    return label;
  });

  constructor() {
    effect(() => {
      this.auth.ui();
      this.params.set({});
      this.isSubmitting.set(false);
    });
  }

  updateField(key: string, value: string): void {
    this.params.update((current) => ({ ...current, [key]: value }));
  }

  onSubmit(): void {
    if (!this.auth.ui() || this.isSubmitting()) {
      return;
    }
    this.isSubmitting.set(true);
    this.auth.submit(this.params());
  }

  onCancel(): void {
    if (!this.auth.ui()) {
      return;
    }
    this.auth.cancel();
  }

  private resolveFieldLabel(key: string, rawLabel?: string): string {
    if (rawLabel && rawLabel !== 'OTP') {
      return rawLabel;
    }
    if (key === 'email') {
      return 'Adresse courriel';
    }
    if (key === 'otp') {
      return 'Code à usage unique (OTP)';
    }
    return rawLabel || key;
  }

  private resolveFieldPlaceholder(key: string, rawPlaceholder?: string): string {
    if (rawPlaceholder === 'Enter email') {
      return 'nom@exemple.fr';
    }
    if (rawPlaceholder === 'Paste OTP here') {
      return 'Coller le code reçu par courriel';
    }
    if (rawPlaceholder) {
      return rawPlaceholder;
    }
    if (key === 'email') {
      return 'nom@exemple.fr';
    }
    if (key === 'otp') {
      return 'Saisir le code reçu';
    }
    return '';
  }

  private formatAlertText(alert: DXCAlert): string {
    const msgParams = alert.messageParams ?? {};
    const email = msgParams['email'] ?? '';
    const unsyncedCount = msgParams['numUnsyncedChanges'] ?? '0';

    switch (alert.messageCode) {
      case 'OTP_SENT':
        return email
          ? `Un code à usage unique vient d'être envoyé à ${email}.`
          : "Un code à usage unique vient d'être envoyé par courriel.";
      case 'INVALID_OTP':
        return 'Le code saisi est invalide ou expiré. Veuillez réessayer.';
      case 'INVALID_EMAIL':
        return "L'adresse courriel renseignée n'est pas valide.";
      case 'LICENSE_LIMIT_REACHED':
        return 'La limite de comptes autorisés pour cette archive est atteinte.';
      case 'LOGOUT_CONFIRMATION':
        return `${unsyncedCount} modification(s) locale(s) non synchronisée(s) seront perdues. Confirmer la déconnexion ?`;
      default:
        return alert.message.replace(
          /\{(\w+)\}/g,
          (_, key: string) => msgParams[key] ?? `{${key}}`
        );
    }
  }

  private alertCssClass(type: DXCAlert['type']): string {
    switch (type) {
      case 'error':
        return 'bg-red-900/10 border-red-900/40 text-red-900';
      case 'warning':
        return 'bg-amber-700/10 border-amber-800/40 text-amber-900';
      case 'info':
      default:
        return 'bg-riso-sand/80 border-riso-ink/40 text-riso-ink';
    }
  }
}
