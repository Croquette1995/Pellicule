import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { inject } from '@angular/core';
import { PersonDetails } from '@models/person';
import { PersonMovieCredit } from '@models/person';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-person-hero',
  standalone: true,
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './person-hero.html',
})
export class PersonHeroComponent {
  protected tmdbApi = inject(TmdbApi);

  person = input.required<PersonDetails>();
  heroPosters = input.required<PersonMovieCredit[]>();
}
