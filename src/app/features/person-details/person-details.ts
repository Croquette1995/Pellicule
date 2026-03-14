import {Component, inject, computed, signal, ElementRef, viewChild, afterNextRender} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DatePipe, SlicePipe } from '@angular/common';
import { TmdbApi } from '@services/api/tmdb-api.service';
import {PeopleService} from '@services/people.service';
import {NavigationService} from '@services/navigation';
import {MovieService} from '@services/movie';

@Component({
  selector: 'app-person-detail',
  standalone: true,
  imports: [DatePipe, SlicePipe],
  templateUrl: './person-details.html',
})
export class PersonDetailsComponent {

  protected peopleService = inject(PeopleService);
  protected tmdbApi = inject(TmdbApi);
  private route = inject(ActivatedRoute);
  protected movieService = inject(MovieService);
  protected toggleVisible = signal(true);
  protected toggleRef = viewChild<ElementRef>('toggleRef');


  protected person = this.peopleService.personDetailsResource;
  protected movieCredits = this.peopleService.personMovieCreditsResource;
  protected tvCredits = this.peopleService.personTvCreditsResource;

  protected showFullBio = signal(false);
  protected viewMode = signal<'grid' | 'list'>('grid');

  // 6 premières affiches dispo pour le collage hero
  protected heroPosters = computed(() =>
    (this.movieCredits.value() ?? [])
      .filter(m => m.poster_path)
      .slice(0, 6)
  );

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.peopleService.currentPersonId.set(id);

    afterNextRender(() => {
      const observer = new IntersectionObserver(
        ([entry]) => this.toggleVisible.set(entry.isIntersecting),
        { threshold: 0 }
      );
      const el = this.toggleRef()?.nativeElement;
      if (el) observer.observe(el);
    });
  }
}
