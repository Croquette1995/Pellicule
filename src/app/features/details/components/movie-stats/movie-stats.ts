import { Component, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { MovieDetails } from '@models/movie';

@Component({
  selector: 'app-movie-stats',
  standalone: true,
  imports: [CurrencyPipe],
  templateUrl: './movie-stats.html',
})
export class MovieStats {
  movie = input.required<MovieDetails>();
}
