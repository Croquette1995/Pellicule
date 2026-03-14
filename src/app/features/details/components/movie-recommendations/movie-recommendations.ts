import { Component, inject, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Movie } from '@models/movie';
import { TmdbApi } from '@services/api/tmdb-api.service';

@Component({
  selector: 'app-movie-recommendations',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './movie-recommendations.html',
})
export class MovieRecommendations {
  recommendations = input.required<Movie[]>();
  movieClicked = output<number>();
  protected tmdbApi = inject(TmdbApi);
}
