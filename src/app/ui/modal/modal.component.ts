import { Component, input, output, ChangeDetectionStrategy, HostListener } from '@angular/core';
import { SafeAreaDirective } from '../safe-area/safe-area.directive';

@Component({
  selector: 'ui-modal',
  standalone: true,
  imports: [SafeAreaDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 bg-black/80 backdrop-blur-xs z-[60] flex items-center justify-center p-4 animate-in fade-in duration-200"
        [appSafeArea]="{ top: true, bottom: true, left: true, right: true }"
        [safeAreaExtra]="{ top: '1rem', bottom: '1rem', left: '1rem', right: '1rem' }"
        (click)="onBackdropClick($event)"
      >
        <div
          class="bg-paper-grain line-art-border rounded-xl w-full max-h-full overflow-y-auto p-5 sm:p-8 relative text-riso-ink shadow-2xl"
          [class]="maxWidthClass()"
          (click)="$event.stopPropagation()"
        >
          <!-- Bouton de fermeture d'imprimerie -->
          @if (showClose()) {
            <button
              type="button"
              (click)="closed.emit()"
              class="absolute top-4 right-4 w-7 h-7 border border-riso-ink/40 bg-riso-sand/60 hover:bg-riso-rust hover:text-white flex items-center justify-center font-mono text-xs transition cursor-pointer select-none"
              title="Fermer (Échap)"
            >
              ✕
            </button>
          }

          <!-- Repères de coupe d'angle Line-Art -->
          <div class="absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-riso-rust pointer-events-none"></div>
          <div class="absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-riso-rust pointer-events-none"></div>

          @if (title()) {
            <div class="border-b border-riso-ink/20 pb-3 mb-4 pr-8">
              @if (subtitle()) {
                <div class="text-[10px] font-mono text-riso-rust uppercase tracking-wider mb-1">
                  {{ subtitle() }}
                </div>
              }
              <h3 class="font-serifhead font-bold text-xl sm:text-2xl text-riso-ink uppercase leading-tight">
                {{ title() }}
              </h3>
            </div>
          }

          <ng-content />
        </div>
      </div>
    }
  `
})
export class ModalComponent {
  readonly open = input<boolean>(false);
  readonly title = input<string>();
  readonly subtitle = input<string>();
  readonly maxWidth = input<'sm' | 'md' | 'lg' | 'xl' | '2xl'>('lg');
  readonly showClose = input<boolean>(true);
  readonly closeOnBackdrop = input<boolean>(true);

  readonly closed = output<void>();

  @HostListener('window:keydown.escape')
  onEscape(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (this.closeOnBackdrop()) {
      this.closed.emit();
    }
  }

  protected maxWidthClass(): string {
    switch (this.maxWidth()) {
      case 'sm': return 'max-w-sm';
      case 'md': return 'max-w-md';
      case 'lg': return 'max-w-lg';
      case 'xl': return 'max-w-xl';
      case '2xl': return 'max-w-2xl';
      default: return 'max-w-lg';
    }
  }
}
