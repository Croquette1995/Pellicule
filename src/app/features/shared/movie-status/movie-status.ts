import { Component, inject, input, signal, ChangeDetectionStrategy } from '@angular/core';
import { MovieService } from '@services/movie';
import { ToastService } from '@services/toast.service';
import { UserMetadata } from '@models/entities/user-metadata';

type StatusAction = 'owned' | 'watched';

@Component({
  selector: 'app-movie-status',
  imports: [],
  templateUrl: './movie-status.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './movie-status.scss',
})
export class MovieStatus {
  meta = input.required<UserMetadata | null | undefined>();
  tmdbId = input.required<number>();

  protected readonly movieService = inject(MovieService);
  private readonly toast = inject(ToastService);

  readonly pendingAction = signal<StatusAction | null>(null);

  async onToggleOwned(): Promise<void> {
    const wasOwned = this.meta()?.isOwned ?? false;
    await this.runStatusAction(
      'owned',
      () => this.movieService.toggleOwned(this.tmdbId()),
      {
        headline: wasOwned ? 'Retiré du rayon' : 'Ajouté au rayon',
        message: wasOwned
          ? 'Ce film a été retiré de votre collection.'
          : 'Ce film a été ajouté à votre collection.',
        title: 'REGISTRE FILMS',
      },
      'Impossible de mettre à jour la collection.'
    );
  }

  async onToggleWatched(): Promise<void> {
    const wasWatched = this.meta()?.isWatched ?? false;
    await this.runStatusAction(
      'watched',
      () => this.movieService.toggleWatched(this.tmdbId()),
      {
        headline: wasWatched ? 'Marqué comme à voir' : 'Visionné en salle',
        message: wasWatched
          ? "Ce film n'est plus marqué comme visionné."
          : 'Ce film a bien été marqué comme vu.',
        title: 'PROJECTION',
      },
      'Impossible de mettre à jour le statut de visionnage.'
    );
  }

  private async runStatusAction(
    action: StatusAction,
    operation: () => Promise<void>,
    successToast: { headline: string; message: string; title: string },
    errorMessage: string
  ): Promise<void> {
    if (this.pendingAction() !== null) return;
    this.pendingAction.set(action);
    try {
      await operation();
      this.toast.show(successToast.headline, successToast.message, successToast.title);
    } catch {
      this.toast.show('Erreur', errorMessage, successToast.title, 'error');
    } finally {
      this.pendingAction.set(null);
    }
  }
}
