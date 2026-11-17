import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { FilmsManager } from './films.manager';
import { MediaCardComponent } from '../shared/media-card/media-card.component';
import { MotionStaggerDirective } from '../../directives/motion/motion-stagger.directive';
import { MotionEnterDirective } from '../../directives/motion/motion-enter.directive';

@Component({
  selector: 'app-films',
  standalone: true,
  imports: [MediaCardComponent, MotionStaggerDirective, MotionEnterDirective],
  providers: [FilmsManager],
  templateUrl: './films.html',
  styleUrl: './films.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Films {
  protected readonly manager = inject(FilmsManager);
}
