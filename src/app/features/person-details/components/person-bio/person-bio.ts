import { Component, input, signal } from '@angular/core';

@Component({
  selector: 'app-person-bio',
  standalone: true,
  templateUrl: './person-bio.html',
})
export class PersonBioComponent {
  biography = input.required<string>();
  protected showFull = signal(false);
}
