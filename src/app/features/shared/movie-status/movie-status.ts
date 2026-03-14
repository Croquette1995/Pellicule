import {Component, inject, input} from '@angular/core';
import {MovieService} from '@services/movie';
import {UserMetadata} from '@models/entities/user-metadata';

@Component({
  selector: 'app-movie-status',
  imports: [],
  templateUrl: './movie-status.html',
  styleUrl: './movie-status.scss',
})
export class MovieStatus {
  meta = input.required<UserMetadata | null | undefined>();
  tmdbId = input.required<number>();
  protected movieService = inject(MovieService);
}
