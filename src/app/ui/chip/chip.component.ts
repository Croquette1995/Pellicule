import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

export type ChipVariant = 'film' | 'genre' | 'filter' | 'removable';

@Component({
  selector: 'ui-chip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (variant()) {
      @case ('film') {
        <span class="inline-flex items-center gap-1.5 px-3 py-1 bg-riso-sand/80 border border-riso-ink text-riso-ink text-[11px] font-mono tracking-tight shadow-line-art-sm select-none">
          <span class="w-1.5 h-1.5 rounded-full bg-riso-rust"></span>
          <ng-content />
        </span>
      }

      @case ('genre') {
        <span
          (click)="clicked.emit($event)"
          class="inline-flex items-center gap-1 px-2.5 py-1 bg-riso-paper border border-riso-ink/60 text-riso-ink text-xs font-sans hover:border-riso-rust transition cursor-pointer select-none"
        >
          <span class="text-riso-rust text-[10px]">✦</span>
          <ng-content />
        </span>
      }

      @case ('filter') {
        <button
          type="button"
          (click)="clicked.emit($event)"
          class="px-3 py-1 rounded text-xs font-mono border transition-all cursor-pointer select-none"
          [class]="active()
            ? 'border-riso-ink bg-riso-rust text-white shadow-line-art-sm'
            : 'border-riso-ink/60 bg-riso-paper text-riso-ink hover:border-riso-rust'"
        >
          <ng-content />
        </button>
      }

      @case ('removable') {
        <span class="inline-flex items-center gap-1.5 px-2 py-0.5 border border-dashed border-riso-ink/60 text-[10px] font-mono bg-riso-sand/40 text-riso-clay select-none">
          <ng-content />
          <button
            type="button"
            (click)="removed.emit($event); $event.stopPropagation()"
            class="hover:text-riso-rust font-bold cursor-pointer transition-colors"
            title="Supprimer"
          >
            ✕
          </button>
        </span>
      }
    }
  `
})
export class ChipComponent {
  readonly variant = input<ChipVariant>('genre');
  readonly active = input<boolean>(false);

  readonly clicked = output<MouseEvent>();
  readonly removed = output<MouseEvent>();
}
