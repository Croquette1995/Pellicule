import { Component, input, inject, ChangeDetectionStrategy } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { PersonTvCredit } from '@models/person';

@Component({
  selector: 'app-person-tv',
  standalone: true,
  imports: [SlicePipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './person-tv.html',
})
export class PersonTvComponent {
  protected tmdbApi = inject(TmdbApi);
  series = input.required<PersonTvCredit[]>();
}
