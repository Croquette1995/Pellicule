import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'ui-rating',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center justify-between gap-4 select-none">
      <div class="space-y-1">
        @if (label()) {
          <div class="text-[10px] font-mono text-riso-muted uppercase tracking-wider">
            {{ label() }}
          </div>
        }
        <div class="flex items-center gap-1.5">
          @for (starNum of [1, 2, 3, 4, 5]; track starNum) {
            <button
              type="button"
              [disabled]="readonly()"
              (click)="onStarClick(starNum)"
              class="focus:outline-none transition-transform"
              [class.cursor-pointer]="!readonly()"
              [class.hover:scale-125]="!readonly()"
              [title]="(starNum * 2) + '/10'"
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
        </div>
      </div>

      @if (showScore()) {
        <div class="text-right border-l-2 border-riso-ink/30 pl-4 shrink-0">
          <div class="text-2xl font-serifhead font-bold text-riso-rust leading-none">
            {{ scoreText() }}
          </div>
          @if (verdict()) {
            <span class="text-[9px] font-mono uppercase tracking-wider text-riso-clay block mt-1">
              {{ verdict() }}
            </span>
          }
        </div>
      }
    </div>
  `
})
export class RatingComponent {
  readonly value = input<number>(8); // score out of 10
  readonly max = input<number>(10);
  readonly readonly = input<boolean>(false);
  readonly label = input<string>("ÉVALUER L'ŒUVRE :");
  readonly showScore = input<boolean>(true);
  readonly customVerdict = input<string>();

  readonly ratingChange = output<number>();

  protected currentStars(): number {
    return Math.round((this.value() / this.max()) * 5);
  }

  protected scoreText(): string {
    return `${this.value().toFixed(1)} / ${this.max()}`;
  }

  protected verdict(): string {
    if (this.customVerdict()) return this.customVerdict()!;
    const val = this.value();
    if (val >= 8.5) return 'CHEF-D\'ŒUVRE';
    if (val >= 7.5) return 'HAUTEMENT RECOMMANDÉ';
    if (val >= 6.0) return 'RECOMMANDÉ';
    if (val >= 4.0) return 'MITIGÉ';
    return 'DÉCONSEILLÉ';
  }

  onStarClick(star: number): void {
    if (this.readonly()) return;
    const newRating = star * 2;
    this.ratingChange.emit(newRating);
  }
}
