import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ToastService } from '../../services/toast.service';
import { PlatformService } from '../../services/platform';

@Component({
  selector: 'ui-toast',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (toastService.currentToast(); as toast) {
      <div
        role="alert"
        class="fixed left-[calc(var(--sal)+0.75rem)] right-[calc(var(--sar)+0.75rem)] sm:left-auto sm:right-[calc(var(--sar)+1.5rem)] sm:w-full sm:max-w-sm bg-paper-grain border-2 border-riso-ink p-4 shadow-2xl z-50 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 cursor-pointer"
        [class]="platformService.isNative ? 'bottom-[calc(5.25rem+var(--sab))]' : 'bottom-[calc(1.5rem+var(--sab))]'"
        (click)="toastService.clear()"
      >
        <div class="flex items-start gap-3">
          <div
            class="w-8 h-8 rounded-full border flex items-center justify-center flex-shrink-0 font-mono text-sm font-bold"
            [class]="iconClass(toast.type)"
          >
            {{ iconSymbol(toast.type) }}
          </div>
          <div class="space-y-0.5 text-xs text-riso-ink pr-3">
            <div class="font-mono text-[10px] text-riso-rust uppercase font-bold tracking-wider">
              {{ toast.title || 'DÉPÊCHE OFFICIELLE' }}
            </div>
            <p class="font-serifhead font-bold text-sm text-riso-ink leading-tight">
              {{ toast.headline }}
            </p>
            <p class="font-editorial italic text-riso-muted leading-snug">
              {{ toast.message }}
            </p>
          </div>
          <button
            type="button"
            (click)="toastService.clear(); $event.stopPropagation()"
            class="text-riso-muted hover:text-riso-ink font-mono text-xs cursor-pointer ml-auto -mt-1"
          >
            ✕
          </button>
        </div>
      </div>
    }
  `
})
export class ToastComponent {
  protected readonly toastService = inject(ToastService);
  protected readonly platformService = inject(PlatformService);

  protected iconSymbol(type?: string): string {
    switch (type) {
      case 'error': return '!';
      case 'warning': return '▲';
      case 'info': return 'ℹ';
      default: return '✓';
    }
  }

  protected iconClass(type?: string): string {
    switch (type) {
      case 'error': return 'border-red-800 bg-red-800/20 text-red-800';
      case 'warning': return 'border-amber-700 bg-amber-700/20 text-amber-700';
      case 'info': return 'border-riso-clay bg-riso-clay/20 text-riso-clay';
      default: return 'border-riso-rust bg-riso-rust/20 text-riso-rust';
    }
  }
}
