import { Component, computed, inject, input, output, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Season, SeasonDetails } from '@models/tv';
import { TvMetadata } from '@models/entities/tv-metadata';
import { TvService } from '@services/tv.service';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { BadgeComponent, CheckboxComponent, ChipComponent } from '../../../../../ui';

@Component({
  selector: 'app-tv-seasons',
  standalone: true,
  imports: [DatePipe, CheckboxComponent, ChipComponent, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tv-seasons.html',
})
export class TvSeasonsComponent {
  readonly tvId = input.required<number>();
  readonly seasons = input.required<Season[]>();
  readonly totalEpisodesInShow = input.required<number>();
  readonly selectedSeasonNumber = input.required<number>();
  readonly seasonDetails = input<SeasonDetails | null>(null);
  readonly isLoadingSeason = input<boolean>(false);
  readonly meta = input<TvMetadata | null | undefined>(null);

  readonly seasonSelected = output<number>();

  protected readonly tvService = inject(TvService);
  protected readonly tmdbApi = inject(TmdbApi);

  readonly orderedSeasons = computed(() => {
    const list = [...this.seasons()];
    return list.sort((a, b) => {
      if (a.season_number === 0) return 1;
      if (b.season_number === 0) return -1;
      return a.season_number - b.season_number;
    });
  });

  readonly activeSeasonSummary = computed(() =>
    this.seasons().find((s) => s.season_number === this.selectedSeasonNumber()) ?? null
  );

  readonly episodes = computed(() => this.seasonDetails()?.episodes ?? []);

  readonly episodeNumbers = computed(() => this.episodes().map((e) => e.episode_number));

  readonly isCurrentSeasonFullyWatched = computed(() =>
    this.tvService.isSeasonWatched(
      this.meta(),
      this.selectedSeasonNumber(),
      this.episodeNumbers()
    )
  );

  readonly currentSeasonProgress = computed(() =>
    this.tvService.getSeasonProgress(
      this.meta(),
      this.selectedSeasonNumber(),
      this.episodes().length || (this.activeSeasonSummary()?.episode_count ?? 0)
    )
  );

  toggleEpisode(episodeNumber: number): void {
    this.tvService.toggleEpisodeWatched(
      this.tvId(),
      this.selectedSeasonNumber(),
      episodeNumber,
      this.totalEpisodesInShow()
    );
  }

  toggleSeasonWatched(): void {
    this.tvService.markSeasonWatched(
      this.tvId(),
      this.selectedSeasonNumber(),
      this.episodeNumbers(),
      this.totalEpisodesInShow()
    );
  }
}
