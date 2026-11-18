import {
  Component,
  input,
  output,
  computed,
  ChangeDetectionStrategy,
} from '@angular/core';

@Component({
  selector: 'ui-rating',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap items-center justify-between gap-4 select-none">
      <div class="space-y-1.5">
        @if (label()) {
          <div class="text-[10px] font-mono text-riso-muted uppercase tracking-wider">
            {{ label() }}
          </div>
        }
        <div class="flex items-center gap-1.5 flex-wrap">
          @for (starNum of [1, 2, 3, 4, 5]; track starNum) {
            <button
              type="button"
              [disabled]="readonly()"
              (click)="onStarClick(starNum)"
              class="focus:outline-none transition-transform"
              [class.cursor-pointer]="!readonly()"
              [class.hover:scale-125]="!readonly()"
              [title]="(starNum * 2) + '/10'"
              [attr.aria-label]="'Noter ' + (starNum * 2) + ' sur 10'"
            >
              <svg
                class="w-6 h-6 transition-colors fill-current"
                [class]="starNum <= currentStars()
                  ? 'text-riso-rust stroke-riso-ink'
                  : 'text-riso-sand stroke-riso-muted'"
                viewBox="0 0 24 24"
                stroke-width="1.5"
              >
                <!-- Glyphe Bobine Film Line-Art -->
                <circle cx="12" cy="12" r="10"/>
                <circle cx="12" cy="12" r="3"/>
                <path d="M12 2v7M12 15v7M2 12h7M15 12h7"/>
              </svg>
            </button>
          }

          @if (!readonly() && allowClear() && value() !== null) {
            <button
              type="button"
              (click)="onClearClick()"
              class="ml-2 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider border border-dashed border-riso-ink/50 text-riso-muted hover:text-riso-rust hover:border-riso-rust bg-riso-sand/40 transition-colors cursor-pointer"
              title="Effacer la note"
            >
              Effacer la note
            </button>
          }
        </div>
      </div>

      @if (showScore()) {
        <div class="text-left sm:text-right sm:border-l-2 border-riso-ink/30 sm:pl-4 shrink-0">
          @if (value() !== null) {
            <div class="text-2xl font-serifhead font-bold text-riso-rust leading-none">
              {{ scoreText() }}
            </div>
            @if (verdict()) {
              <span class="text-[9px] font-mono uppercase tracking-wider text-riso-clay block mt-1">
                {{ verdict() }}
              </span>
            }
          } @else {
            <div class="text-sm font-mono font-bold uppercase tracking-wider text-riso-muted leading-none">
              Non noté
            </div>
            @if (!readonly()) {
              <span class="text-[9px] font-mono uppercase tracking-wider text-riso-muted/80 block mt-1">
                À ÉVALUER
              </span>
            }
          }
        </div>
      }
    </div>
  `,
})
export class RatingComponent {
  readonly value = input<number | null>(null); // score out of 10 or null when unrated
  readonly max = input<number>(10);
  readonly readonly = input<boolean>(false);
  readonly allowClear = input<boolean>(true);
  readonly label = input<string>("ÉVALUER L'ŒUVRE :");
  readonly showScore = input<boolean>(true);
  readonly customVerdict = input<string>();

  readonly ratingChange = output<number | null>();

  protected readonly currentStars = computed(() => {
    const val = this.value();
    if (val === null) return 0;
    return Math.round((val / this.max()) * 5);
  });

  protected readonly scoreText = computed(() => {
    const val = this.value();
    if (val === null) return 'Non noté';
    return `${val.toFixed(1)} / ${this.max()}`;
  });

  protected readonly verdict = computed(() => {
    if (this.customVerdict()) return this.customVerdict()!;
    const val = this.value();
    if (val === null) return '';
    if (val >= 8.5) return "CHEF-D'ŒUVRE";
    if (val >= 7.5) return 'HAUTEMENT RECOMMANDÉ';
    if (val >= 6.0) return 'RECOMMANDÉ';
    if (val >= 4.0) return 'MITIGÉ';
    return 'DÉCONSEILLÉ';
  });

  onStarClick(star: number): void {
    if (this.readonly()) return;
    const newRating = star * 2;
    this.ratingChange.emit(newRating);
  }

  onClearClick(): void {
    if (this.readonly()) return;
    this.ratingChange.emit(null);
  }
}
