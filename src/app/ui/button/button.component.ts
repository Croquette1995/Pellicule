import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ticket' | 'icon' | 'ghost' | 'success' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'ui-button',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (variant()) {
      @case ('ticket') {
        <button
          [type]="type()"
          [disabled]="disabled()"
          (click)="clicked.emit($event)"
          class="relative inline-flex items-center gap-2.5 px-4 py-2 bg-riso-sand border line-art-border text-riso-ink font-mono text-xs tracking-wider uppercase shadow-line-art hover:bg-riso-sand/80 active:translate-x-0.5 active:translate-y-0.5 transition-all select-none disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
        >
          <span class="w-2 h-2 border-r border-b border-riso-ink transform rotate-45 shrink-0"></span>
          <ng-content />
          @if (ticketNo()) {
            <span class="text-[9px] text-riso-rust border-l border-dashed border-riso-ink/50 pl-2 shrink-0">
              № {{ ticketNo() }}
            </span>
          }
        </button>
      }

      @case ('primary') {
        <button
          [type]="type()"
          [disabled]="disabled()"
          (click)="clicked.emit($event)"
          class="inline-flex items-center justify-center gap-2 px-4 py-2 bg-riso-rust text-white font-mono text-xs uppercase tracking-wider border border-riso-ink shadow-line-art hover:bg-riso-clay active:translate-x-0.5 active:translate-y-0.5 transition-all select-none disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
          [class.px-3]="size() === 'sm'"
          [class.py-1.5]="size() === 'sm'"
          [class.text-[11px]]="size() === 'sm'"
        >
          <ng-content />
        </button>
      }

      @case ('secondary') {
        <button
          [type]="type()"
          [disabled]="disabled()"
          (click)="clicked.emit($event)"
          class="relative inline-flex items-center justify-center gap-2 px-3.5 py-1.5 border border-riso-ink/80 text-riso-ink text-xs font-editorial hover:border-riso-rust hover:text-riso-rust bg-riso-paper transition-all select-none disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
        >
          <span class="absolute -top-1 -left-1 w-1.5 h-1.5 border-t border-l border-riso-ink"></span>
          <span class="absolute -bottom-1 -right-1 w-1.5 h-1.5 border-b border-r border-riso-ink"></span>
          <ng-content />
        </button>
      }

      @case ('icon') {
        <button
          [type]="type()"
          [disabled]="disabled()"
          [title]="title()"
          (click)="clicked.emit($event)"
          class="w-9 h-9 border border-riso-ink bg-riso-sand/60 hover:bg-riso-sand flex items-center justify-center text-riso-ink shadow-line-art-sm active:translate-x-0.5 active:translate-y-0.5 transition-all select-none disabled:opacity-50 disabled:pointer-events-none cursor-pointer shrink-0"
        >
          <ng-content />
        </button>
      }

      @case ('ghost') {
        <button
          [type]="type()"
          [disabled]="disabled()"
          (click)="clicked.emit($event)"
          class="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 text-xs font-mono text-riso-muted hover:text-riso-rust hover:bg-riso-sand/40 border border-transparent hover:border-riso-ink/30 transition-all select-none disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
        >
          <ng-content />
        </button>
      }

      @case ('success') {
        <button
          [type]="type()"
          [disabled]="disabled()"
          (click)="clicked.emit($event)"
          class="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-800 text-white font-mono text-xs uppercase tracking-wider border border-riso-ink shadow-line-art-sm hover:bg-emerald-900 active:translate-x-0.5 active:translate-y-0.5 transition-all select-none disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
        >
          <ng-content />
        </button>
      }

      @case ('danger') {
        <button
          [type]="type()"
          [disabled]="disabled()"
          (click)="clicked.emit($event)"
          class="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-red-900 text-white font-mono text-xs uppercase tracking-wider border border-riso-ink shadow-line-art-sm hover:bg-red-950 active:translate-x-0.5 active:translate-y-0.5 transition-all select-none disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
        >
          <ng-content />
        </button>
      }
    }
  `
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly disabled = input<boolean>(false);
  readonly ticketNo = input<string | number>();
  readonly title = input<string>('');

  readonly clicked = output<MouseEvent>();
}
