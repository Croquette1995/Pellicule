import { Component, inject, input, ChangeDetectionStrategy } from '@angular/core';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { ResourceRef } from '@angular/core';

@Component({
  selector: 'app-trending-people',
  imports: [],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './trending-people.html',
})
export class TrendingPeopleComponent {
  resource = input.required<ResourceRef<any[] | undefined>>();
  protected tmdbApi = inject(TmdbApi);
}
