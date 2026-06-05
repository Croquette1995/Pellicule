import { Component, input, signal, inject, ElementRef, viewChild, afterNextRender, ChangeDetectionStrategy } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieService } from '@services/movie';
import { PersonMovieCredit } from '@models/person';

@Component({
  selector: 'app-person-filmography',
  standalone: true,
  imports: [SlicePipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './person-filmography.html',
})
export class PersonFilmographyComponent {
  protected tmdbApi = inject(TmdbApi);
  protected movieService = inject(MovieService);

  movies = input.required<PersonMovieCredit[]>();

  protected viewMode = signal<'grid' | 'list'>('grid');
  protected toggleVisible = signal(true);
  protected toggleRef = viewChild<ElementRef>('toggleRef');

  constructor() {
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
