import { Component, input, output, computed, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'ui-film-timeline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-2 select-none">
      <div class="flex justify-between items-center text-[10px] font-mono text-riso-muted">
        <span>{{ title() }}</span>
        <span class="text-riso-clay font-bold">{{ resolvedCounterLabel() }}</span>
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
              class="py-1 border border-riso-ink transition-all cursor-pointer truncate px-0.5"
              [class]="frameClass(idx)"
              [title]="frameTitle(idx)"
            >
              {{ frameLabel(idx) }}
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
  readonly labels = input<string[] | null>(null);
  readonly counterLabel = input<string | null>(null);
  readonly activeIndices = input<number[] | null>(null);
  readonly selectedIndex = input<number | null>(null);

  readonly frameClicked = output<number>();

  protected readonly resolvedCounterLabel = computed(
    () => this.counterLabel() ?? `${this.current()} / ${this.total()} PHOTOGRAMMES`
  );

  protected frameList(): number[] {
    return Array.from({ length: Math.max(1, this.total()) }, (_, i) => i);
  }

  protected sprocketList(): number[] {
    const count = Math.min(16, Math.max(6, this.total() * 2));
    return Array.from({ length: count }, (_, i) => i);
  }

  protected frameLabel(idx: number): string {
    const customLabels = this.labels();
    if (customLabels && customLabels[idx] !== undefined) {
      return customLabels[idx];
    }
    return `E${idx + 1 < 10 ? '0' + (idx + 1) : idx + 1}`;
  }

  protected frameTitle(idx: number): string {
    const customLabels = this.labels();
    if (customLabels && customLabels[idx] !== undefined) {
      return customLabels[idx];
    }
    return `Épisode / Cadre ${idx + 1}`;
  }

  protected frameClass(idx: number): string {
    const selected = this.selectedIndex();
    if (selected !== null && idx === selected) {
      return 'bg-riso-rust text-white font-bold shadow-xs';
    }

    const active = this.activeIndices();
    if (active !== null) {
      return active.includes(idx)
        ? 'bg-riso-clay/85 text-white font-bold hover:bg-riso-rust'
        : 'bg-riso-paper text-riso-muted hover:border-riso-rust';
    }

    if (idx < this.current()) {
      return 'bg-riso-rust text-white font-bold';
    }
    if (idx === this.current()) {
      return 'bg-riso-clay text-white font-bold animate-pulse';
    }
    return 'bg-riso-paper text-riso-muted hover:border-riso-rust';
  }
}
