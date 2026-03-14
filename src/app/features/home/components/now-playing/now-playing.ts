import { Component, inject, input } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieService } from '@services/movie';
import { ResourceRef } from '@angular/core';
import { Movie } from '@models/movie';

@Component({
  selector: 'app-now-playing',
  imports: [DatePipe, DecimalPipe],
  templateUrl: './now-playing.html',
})
export class NowPlayingComponent {
  resource = input.required<ResourceRef<Movie[] | undefined>>();
  protected tmdbApi = inject(TmdbApi);
  protected movieService = inject(MovieService);
}
