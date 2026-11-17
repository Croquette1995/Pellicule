import { Component, inject, computed, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { PeopleService } from '@services/people.service';
import { PersonHeroComponent } from './components/person-hero/person-hero';
import { PersonBioComponent } from './components/person-bio/person-bio';
import { PersonFilmographyComponent } from './components/person-filmography/person-filmography';
import { PersonTvComponent } from './components/person-tv/person-tv';
import { PersonImdbComponent } from './components/person-imdb/person-imdb';

@Component({
  selector: 'app-person-detail',
  standalone: true,
  imports: [
    PersonHeroComponent,
    PersonBioComponent,
    PersonFilmographyComponent,
    PersonTvComponent,
    PersonImdbComponent,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './person-details.html',
})
export class PersonDetailsComponent {
  protected peopleService = inject(PeopleService);
  private route = inject(ActivatedRoute);

  protected person = this.peopleService.personDetailsResource;
  protected movieCredits = this.peopleService.personMovieCreditsResource;
  protected tvCredits = this.peopleService.personTvCreditsResource;

  protected heroPosters = computed(() =>
    (this.movieCredits.value() ?? [])
      .filter(m => m.poster_path)
      .slice(0, 6)
  );

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.peopleService.currentPersonId.set(id);
  }
}
