import { Component, inject, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MovieService } from '../../../services/movie';
import { Observable } from 'rxjs';
import { Movie } from '../../../models/movie';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-details-movie',
  imports: [MatProgressSpinnerModule],
  templateUrl: './details-movie.html',
  styleUrl: './details-movie.scss',
})
export class DetailsMovie {
  private movieService = inject(MovieService);
  public data: {id: number} = inject(MAT_DIALOG_DATA);
  public dialogRef = inject(MatDialogRef<DetailsMovie>);

  // On utilise un Signal pour charger la donnée de manière réactive
  // Pas besoin de constructor du tout !
  movie = toSignal(this.movieService.getDetailsMovie(this.data.id), {initialValue: null});

  closeModal() {
    this.dialogRef.close();
  }

}

