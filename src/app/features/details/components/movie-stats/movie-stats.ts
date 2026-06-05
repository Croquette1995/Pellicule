import {Component, computed, input, ChangeDetectionStrategy} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { MovieDetails } from '@models/movie';

@Component({
  selector: 'app-movie-stats',
  standalone: true,
  imports: [CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './movie-stats.html',
})
export class MovieStats {
  movie = input.required<MovieDetails>();

  stars = computed(() => {
    const filled = Math.round(this.movie().vote_average / 2);
    return Array.from({ length: 5 }, (_, i) => i < filled);
  });
}
