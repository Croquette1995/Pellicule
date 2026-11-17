import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'ui-film-timeline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-2 select-none">
      <div class="flex justify-between items-center text-[10px] font-mono text-riso-muted">
        <span>{{ title() }}</span>
        <span class="text-riso-clay font-bold">{{ current() }} / {{ total() }} PHOTOGRAMMES</span>
      </div>

      <!-- Négatif 35mm découpé -->
      <div class="bg-riso-sand/80 border border-riso-ink p-1.5 space-y-1">
        <!-- Perforations supérieures -->
        <div class="flex justify-between px-1">
          @for (p of sprocketList(); track $index) {
            <span class="w-1 h-1.5 bg-riso-ink/60 rounded-xs"></span>
          }
        </div>

        <!-- Cadres photogrammes -->
        <div class="grid gap-1 text-center font-mono text-[9px]" [style.grid-template-columns]="'repeat(' + total() + ', minmax(0, 1fr))'">
          @for (idx of frameList(); track idx) {
            <div
              (click)="frameClicked.emit(idx)"
              class="py-1 border border-riso-ink transition-all cursor-pointer"
              [class]="idx < current()
                ? 'bg-riso-rust text-white font-bold'
                : (idx === current()
                  ? 'bg-riso-clay text-white font-bold animate-pulse'
                  : 'bg-riso-paper text-riso-muted hover:border-riso-rust')"
              [title]="'Épisode / Cadre ' + (idx + 1)"
            >
              E{{ (idx + 1) < 10 ? '0' + (idx + 1) : (idx + 1) }}
            </div>
          }
        </div>

        <!-- Perforations inférieures -->
        <div class="flex justify-between px-1">
          @for (p of sprocketList(); track $index) {
            <span class="w-1 h-1.5 bg-riso-ink/60 rounded-xs"></span>
          }
        </div>
      </div>
    </div>
  `
})
export class FilmTimelineComponent {
  readonly title = input<string>('CHRONOLOGIE DE DIFFUSION');
  readonly current = input<number>(0);
  readonly total = input<number>(10);

  readonly frameClicked = output<number>();

  protected frameList(): number[] {
    return Array.from({ length: Math.max(1, this.total()) }, (_, i) => i);
  }

  protected sprocketList(): number[] {
    const count = Math.min(16, Math.max(6, this.total() * 2));
    return Array.from({ length: count }, (_, i) => i);
  }
}
