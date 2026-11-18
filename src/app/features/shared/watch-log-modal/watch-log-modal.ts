import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { WatchContext, WatchLogEntity } from '@models/entities/watch-log.entity';
import { getTodayIsoDate, WATCH_CONTEXT_OPTIONS } from '../../../utils/date.utils';
import {
  ButtonComponent,
  ChipComponent,
  InputComponent,
  ModalComponent,
  RatingComponent,
  SwitchComponent,
} from '../../../ui';

export interface WatchLogFormValue {
  watchedAt: string;
  context: WatchContext;
  isRewatch: boolean;
  rating: number | null;
  review: string;
  favoriteQuote: string;
}

@Component({
  selector: 'app-watch-log-modal',
  standalone: true,
  imports: [
    ModalComponent,
    InputComponent,
    ChipComponent,
    SwitchComponent,
    RatingComponent,
    ButtonComponent,
  ],
  templateUrl: './watch-log-modal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WatchLogModalComponent {
  readonly open = input<boolean>(false);
  readonly movieTitle = input<string>('');
  readonly initialLog = input<WatchLogEntity | null>(null);
  readonly defaultIsRewatch = input<boolean>(false);
  readonly defaultRating = input<number | null>(null);
  readonly isSaving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<WatchLogFormValue>();

  protected readonly contextOptions = WATCH_CONTEXT_OPTIONS;

  readonly watchedAt = signal<string>(getTodayIsoDate());
  readonly context = signal<WatchContext>('home');
  readonly isRewatch = signal<boolean>(false);
  readonly rating = signal<number | null>(null);
  readonly review = signal<string>('');
  readonly favoriteQuote = signal<string>('');

  readonly isEditMode = computed(() => this.initialLog() !== null);

  readonly modalTitle = computed(() =>
    this.isEditMode() ? 'Modifier la fiche de visionnage' : 'Consigner un visionnage'
  );

  readonly modalSubtitle = computed(() => {
    const title = this.movieTitle();
    return title ? `JOURNAL DE PROJECTION · ${title}` : 'JOURNAL DE PROJECTION';
  });

  readonly isValid = computed(() => /^\d{4}-\d{2}-\d{2}$/.test(this.watchedAt().trim()));

  private readonly syncFormEffect = effect(() => {
    if (!this.open()) return;
    const log = this.initialLog();
    if (log) {
      this.watchedAt.set(log.watchedAt || getTodayIsoDate());
      this.context.set(log.context ?? 'home');
      this.isRewatch.set(log.isRewatch);
      this.rating.set(log.rating ?? null);
      this.review.set(log.review ?? '');
      this.favoriteQuote.set(log.favoriteQuote ?? '');
    } else {
      this.watchedAt.set(getTodayIsoDate());
      this.context.set('home');
      this.isRewatch.set(this.defaultIsRewatch());
      this.rating.set(this.defaultRating());
      this.review.set('');
      this.favoriteQuote.set('');
    }
  });

  onReviewInput(event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value;
    this.review.set(value);
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    if (!this.isValid() || this.isSaving()) return;

    this.submitted.emit({
      watchedAt: this.watchedAt().trim(),
      context: this.context(),
      isRewatch: this.isRewatch(),
      rating: this.rating(),
      review: this.review().trim(),
      favoriteQuote: this.favoriteQuote().trim(),
    });
  }
}
