import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

export type ViewMode = 'grid' | 'table';

@Component({
  selector: 'ui-view-toggle',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="inline-flex flex-col">
      @if (label()) {
        <label class="block text-[10px] font-mono text-riso-muted mb-1 uppercase tracking-wider select-none">
          {{ label() }}
        </label>
      }
      <div class="flex border border-riso-ink p-0.5 bg-riso-sand/40 rounded-xs select-none">
        <button
          type="button"
          (click)="modeChange.emit('grid')"
          class="px-3 py-1 text-[11px] font-mono transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          [class]="mode() === 'grid'
            ? 'bg-riso-rust text-white font-bold shadow-xs'
            : 'text-riso-muted hover:text-riso-ink'"
          title="Affichage en planches-contacts 35mm"
        >
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
            <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
          </svg>
          <span>{{ gridLabel() }}</span>
        </button>

        <button
          type="button"
          (click)="modeChange.emit('table')"
          class="px-3 py-1 text-[11px] font-mono transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          [class]="mode() === 'table'
            ? 'bg-riso-rust text-white font-bold shadow-xs'
            : 'text-riso-muted hover:text-riso-ink'"
          title="Affichage en feuilletoir registre"
        >
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
            <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
          <span>{{ tableLabel() }}</span>
        </button>
      </div>
    </div>
  `
})
export class ViewToggleComponent {
  readonly mode = input<ViewMode>('grid');
  readonly label = input<string>('DISPOSITION VISUELLE');
  readonly gridLabel = input<string>('Planches');
  readonly tableLabel = input<string>('Feuilletoir');

  readonly modeChange = output<ViewMode>();
}
