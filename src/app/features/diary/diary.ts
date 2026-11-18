import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MotionEnterDirective } from '../../directives/motion/motion-enter.directive';
import { MotionStaggerDirective } from '../../directives/motion/motion-stagger.directive';
import {
  BadgeComponent,
  ButtonComponent,
  ChipComponent,
  FilmTimelineComponent,
  ModalComponent,
  SearchInputComponent,
} from '../../ui';
import { WATCH_CONTEXT_OPTIONS } from '../../utils/date.utils';
import { WatchLogModalComponent } from '../shared/watch-log-modal/watch-log-modal';
import { DiaryManager } from './diary.manager';

@Component({
  selector: 'app-diary',
  standalone: true,
  imports: [
    RouterLink,
    BadgeComponent,
    ButtonComponent,
    ChipComponent,
    FilmTimelineComponent,
    ModalComponent,
    SearchInputComponent,
    MotionEnterDirective,
    MotionStaggerDirective,
    WatchLogModalComponent,
  ],
  providers: [DiaryManager],
  templateUrl: './diary.html',
  styleUrl: './diary.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DiaryComponent {
  protected readonly manager = inject(DiaryManager);
  protected readonly contextOptions = WATCH_CONTEXT_OPTIONS;
}
