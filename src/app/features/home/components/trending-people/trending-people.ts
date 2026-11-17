import { Component, inject, input, computed, ChangeDetectionStrategy } from '@angular/core';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { ResourceRef } from '@angular/core';
import { Cast, Crew, Person } from '@models/person';
import { NavigationService } from '@services/navigation';
import { MediaCardComponent } from '../../../shared/media-card/media-card.component';
import { toMediaCardFromPerson } from '@models/media-card.model';

@Component({
  selector: 'app-trending-people',
  standalone: true,
  imports: [MediaCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trending-people.html',
})
export class TrendingPeopleComponent {
  resource = input.required<ResourceRef<(Cast | Crew | Person)[] | undefined>>();

  protected tmdbApi = inject(TmdbApi);
  protected navigationService = inject(NavigationService);

  readonly peopleCards = computed(() => {
    const list = this.resource().value() ?? [];
    return list.map(person => {
      const profileUrl = this.tmdbApi.getProfileUrl(person.profile_path, 'w300');
      return toMediaCardFromPerson(person, profileUrl);
    });
  });
}
