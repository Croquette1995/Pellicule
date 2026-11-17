import { Component, computed, inject, input, ChangeDetectionStrategy } from '@angular/core';
import { TvDetails } from '@models/tv';
import { TvMetadata, TvWatchStatus } from '@models/entities/tv-metadata';
import { TvService } from '@services/tv.service';
import { ChipComponent } from '../../../../../ui';

@Component({
  selector: 'app-tv-stats',
  standalone: true,
  imports: [ChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tv-stats.html',
})
export class TvStatsComponent {
  readonly tv = input.required<TvDetails>();
  readonly meta = input<TvMetadata | null | undefined>(null);

  protected readonly tvService = inject(TvService);

  readonly stars = computed(() => {
    const filled = Math.round(this.tv().vote_average / 2);
    return Array.from({ length: 5 }, (_, i) => i < filled);
  });

  readonly watchedCount = computed(() => this.meta()?.watchedEpisodes?.length ?? 0);

  readonly progressPercent = computed(() => {
    const total = this.tv().number_of_episodes;
    if (!total || total <= 0) return 0;
    return Math.min(100, Math.round((this.watchedCount() / total) * 100));
  });

  readonly statusOptions: { key: TvWatchStatus; label: string }[] = [
    { key: 'to_watch', label: 'À voir' },
    { key: 'watching', label: 'En cours' },
    { key: 'completed', label: 'Terminée' },
  ];
}
