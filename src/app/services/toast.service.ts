import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
  id: string;
  title?: string;
  headline: string;
  message: string;
  type?: 'success' | 'info' | 'warning' | 'error';
  duration?: number;
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  readonly currentToast = signal<ToastMessage | null>(null);
  private timer: any = null;

  show(headline: string, message: string, title = 'DÉPÊCHE OFFICIELLE', type: 'success' | 'info' | 'warning' | 'error' = 'success', duration = 4000): void {
    if (this.timer) {
      clearTimeout(this.timer);
    }

    const toast: ToastMessage = {
      id: Math.random().toString(36).substring(2, 9),
      title,
      headline,
      message,
      type,
      duration
    };

    this.currentToast.set(toast);

    if (duration > 0) {
      this.timer = setTimeout(() => {
        this.clear();
      }, duration);
    }
  }

  clear(): void {
    this.currentToast.set(null);
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
