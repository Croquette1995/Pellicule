import { Component, inject, input, ChangeDetectionStrategy } from '@angular/core';
import { MovieDetails } from '@models/movie';
import { TmdbApi } from '@services/api/tmdb-api.service';
import {DatePipe, DecimalPipe} from '@angular/common';
import {GenreBadgesComponent} from '../../../shared/genre-badges/genre-badges';

@Component({
  selector: 'app-movie-hero',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    GenreBadgesComponent,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './movie-hero.html',
})
export class MovieHero {
  movie = input.required<MovieDetails>();
  protected tmdbApi = inject(TmdbApi);
}
