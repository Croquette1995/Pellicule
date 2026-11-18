import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MotionEnterDirective } from '../../directives/motion/motion-enter.directive';
import { MotionStaggerDirective } from '../../directives/motion/motion-stagger.directive';
import { BadgeComponent, ButtonComponent, ChipComponent } from '../../ui';
import { StatsManager } from './stats.manager';

@Component({
  selector: 'app-stats',
  standalone: true,
  imports: [
    RouterLink,
    BadgeComponent,
    ButtonComponent,
    ChipComponent,
    MotionEnterDirective,
    MotionStaggerDirective,
  ],
  providers: [StatsManager],
  templateUrl: './stats.html',
  styleUrl: './stats.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatsComponent {
  protected readonly manager = inject(StatsManager);

  protected readonly svgWidth = 640;
  protected readonly svgHeight = 228;
  protected readonly baselineY = 176;
  protected readonly maxBarHeight = 142;

  protected readonly decadeBars = computed(() => {
    const buckets = this.manager.vm().decades;
    const count = Math.max(1, buckets.length);
    const slotWidth = this.svgWidth / count;
    const barWidth = Math.min(46, Math.round(slotWidth * 0.58));

    return buckets.map((bucket, index) => {
      const barX = Math.round(index * slotWidth + (slotWidth - barWidth) / 2);
      const barH =
        bucket.count > 0
          ? Math.max(12, Math.round((bucket.barHeightPercent / 100) * this.maxBarHeight))
          : 6;
      const barY = this.baselineY - barH;
      const centerX = Math.round(barX + barWidth / 2);

      return {
        ...bucket,
        barX,
        barY,
        barWidth,
        barH,
        centerX,
      };
    });
  });

  protected readonly peakDecade = computed(() => {
    const buckets = this.manager.vm().decades;
    return buckets.find((b) => b.isPeak) ?? null;
  });

  constructor() {
    effect(() => {
      const vm = this.manager.vm();
      if (!vm.isEmptyLibrary && vm.canBackfill) {
        void this.manager.triggerBackfillIfNeeded();
      }
    });
  }

  protected formatDelta(delta: number | null): string {
    if (delta === null) return '—';
    const prefix = delta > 0 ? '+' : '';
    return `${prefix}${delta.toFixed(1)}`;
  }
}
