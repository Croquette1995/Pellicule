import { Component, input } from '@angular/core';

@Component({
  selector: 'app-person-imdb',
  standalone: true,
  templateUrl: './person-imdb.html',
})
export class PersonImdbComponent {
  imdbId = input.required<string>();
}
