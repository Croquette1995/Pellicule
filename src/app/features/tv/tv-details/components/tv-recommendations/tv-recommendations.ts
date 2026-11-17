import { Component, inject, input, output, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { TVShow } from '@models/tv';
import { TmdbApi } from '@services/api/tmdb-api.service';

@Component({
  selector: 'app-tv-recommendations',
  standalone: true,
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tv-recommendations.html',
})
export class TvRecommendationsComponent {
  readonly recommendations = input.required<TVShow[]>();
  readonly tvClicked = output<number>();
  protected readonly tmdbApi = inject(TmdbApi);
}
