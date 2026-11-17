import { Component, input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-person-imdb',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './person-imdb.html',
})
export class PersonImdbComponent {
  imdbId = input.required<string>();
}
