import { Component, inject, input } from '@angular/core';
import { Movie } from '@models/movie';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieService } from '@services/movie';
import {DecimalPipe} from '@angular/common';

@Component({
  selector: 'app-featured-movie',
  imports: [
    DecimalPipe
  ],
  templateUrl: './featured-movie.html',
})
export class FeaturedMovieComponent {
  movie = input.required<Movie | null>();
  protected tmdbApi = inject(TmdbApi);
  protected movieService = inject(MovieService);
}
