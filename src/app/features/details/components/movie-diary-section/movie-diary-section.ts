import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { WatchContext, WatchLogEntity } from '@models/entities/watch-log.entity';
import { MovieService } from '@services/movie';
import { ToastService } from '@services/toast.service';
import { formatIsoDateFr, getWatchContextMeta } from '../../../../utils/date.utils';
import { BadgeComponent, ButtonComponent, ModalComponent } from '../../../../ui';
import { MotionStaggerDirective } from '../../../../directives/motion/motion-stagger.directive';
import {
  WatchLogFormValue,
  WatchLogModalComponent,
} from '../../../shared/watch-log-modal/watch-log-modal';

@Component({
  selector: 'app-movie-diary-section',
  standalone: true,
  imports: [
    BadgeComponent,
    ButtonComponent,
    ModalComponent,
    MotionStaggerDirective,
    WatchLogModalComponent,
  ],
  templateUrl: './movie-diary-section.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MovieDiarySectionComponent {
  private readonly movieService = inject(MovieService);
  private readonly toast = inject(ToastService);

  readonly tmdbId = input.required<number>();
  readonly movieTitle = input.required<string>();
  readonly logs = input<WatchLogEntity[]>([]);
  readonly defaultRating = input<number | null>(null);

  readonly isModalOpen = signal(false);
  readonly editingLog = signal<WatchLogEntity | null>(null);
  readonly logPendingDelete = signal<WatchLogEntity | null>(null);
  readonly isSaving = signal(false);
  readonly isDeleting = signal(false);

  readonly defaultIsRewatch = computed(() => this.logs().length > 0);
  readonly logsCountLabel = computed(() => {
    const count = this.logs().length;
    return count > 1 ? `${count} PROJECTIONS` : `${count} PROJECTION`;
  });

  openCreateModal(): void {
    this.editingLog.set(null);
    this.isModalOpen.set(true);
  }

  openEditModal(log: WatchLogEntity): void {
    this.editingLog.set(log);
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    if (this.isSaving()) return;
    this.isModalOpen.set(false);
    this.editingLog.set(null);
  }

  async onModalSubmit(formValue: WatchLogFormValue): Promise<void> {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    try {
      const target = this.editingLog();
      if (target?.id) {
        await this.movieService.updateWatchLog(target.id, formValue);
      } else {
        await this.movieService.addWatchLog({
          tmdbId: this.tmdbId(),
          ...formValue,
        });
      }
      this.isModalOpen.set(false);
      this.editingLog.set(null);
    } catch {
      this.toast.show(
        'Erreur',
        "Impossible d'archiver ce visionnage dans le journal.",
        'JOURNAL',
        'error'
      );
    } finally {
      this.isSaving.set(false);
    }
  }

  requestDelete(log: WatchLogEntity): void {
    this.logPendingDelete.set(log);
  }

  cancelDelete(): void {
    if (this.isDeleting()) return;
    this.logPendingDelete.set(null);
  }

  async confirmDelete(): Promise<void> {
    const log = this.logPendingDelete();
    if (!log?.id || this.isDeleting()) return;

    this.isDeleting.set(true);
    try {
      await this.movieService.deleteWatchLog(log.id);
      this.logPendingDelete.set(null);
    } catch {
      this.toast.show(
        'Erreur',
        'Impossible de supprimer cette entrée du journal.',
        'JOURNAL',
        'error'
      );
    } finally {
      this.isDeleting.set(false);
    }
  }

  protected formatDate(isoDate: string): string {
    return formatIsoDateFr(isoDate);
  }

  protected contextMeta(context?: WatchContext) {
    return getWatchContextMeta(context);
  }
}
