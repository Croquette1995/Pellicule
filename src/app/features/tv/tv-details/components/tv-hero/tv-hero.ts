import { Component, inject, input, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { TvDetails } from '@models/tv';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { GenreBadgesComponent } from '../../../../shared/genre-badges/genre-badges';
import { BadgeComponent } from '../../../../../ui';

@Component({
  selector: 'app-tv-hero',
  standalone: true,
  imports: [DatePipe, DecimalPipe, GenreBadgesComponent, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tv-hero.html',
})
export class TvHeroComponent {
  readonly tv = input.required<TvDetails>();
  protected readonly tmdbApi = inject(TmdbApi);
}
