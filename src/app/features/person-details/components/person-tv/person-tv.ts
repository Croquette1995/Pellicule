import { Component, input, inject, computed, ChangeDetectionStrategy } from '@angular/core';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { NavigationService } from '@services/navigation';
import { PersonTvCredit } from '@models/person';
import { MediaCardComponent } from '../../../shared/media-card/media-card.component';
import { toMediaCardFromTv } from '@models/media-card.model';

@Component({
  selector: 'app-person-tv',
  standalone: true,
  imports: [MediaCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './person-tv.html',
})
export class PersonTvComponent {
  protected tmdbApi = inject(TmdbApi);
  protected navigationService = inject(NavigationService);
  series = input.required<PersonTvCredit[]>();

  readonly seriesCards = computed(() =>
    this.series().map(s => {
      const posterUrl = this.tmdbApi.getPosterUrl(s.poster_path, 'w185');
      return toMediaCardFromTv(s, undefined, posterUrl);
    })
  );
}
