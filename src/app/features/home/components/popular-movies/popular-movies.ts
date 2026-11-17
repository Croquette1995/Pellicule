import { Component, inject, input, ChangeDetectionStrategy } from '@angular/core';
import { DecimalPipe, DatePipe } from '@angular/common';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieService } from '@services/movie';
import { ResourceRef } from '@angular/core';
import { Movie } from '@models/movie';

@Component({
  selector: 'app-popular-movies',
  imports: [DecimalPipe, DatePipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './popular-movies.html',
})
export class PopularMoviesComponent {
  resource = input.required<ResourceRef<Movie[] | undefined>>();
  protected tmdbApi = inject(TmdbApi);
  protected movieService = inject(MovieService);
}
