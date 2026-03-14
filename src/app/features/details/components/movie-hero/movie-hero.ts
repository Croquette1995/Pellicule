import { Component, inject, input } from '@angular/core';
import { MovieDetails } from '@models/movie';
import { TmdbApi } from '@services/api/tmdb-api.service';
import {DatePipe} from '@angular/common';

@Component({
  selector: 'app-movie-hero',
  standalone: true,
  imports: [
    DatePipe
  ],
  templateUrl: './movie-hero.html',
})
export class MovieHero {
  movie = input.required<MovieDetails>();
  protected tmdbApi = inject(TmdbApi);
}
