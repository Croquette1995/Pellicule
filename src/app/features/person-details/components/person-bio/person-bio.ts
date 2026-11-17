import { Component, input, signal, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-person-bio',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './person-bio.html',
})
export class PersonBioComponent {
  biography = input.required<string>();
  protected showFull = signal(false);
}
