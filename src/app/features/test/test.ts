import { Component, computed, effect, inject, Signal, signal, WritableSignal } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatAnchor } from "@angular/material/button";
import { MovieService } from '../../services/movie';
import { MatDialog } from '@angular/material/dialog';
import { DetailsMovie } from '../modals/details-movie/details-movie';
import { FileSystemService } from '../../services/file-system';
import { CommonModule, DatePipe, JsonPipe } from '@angular/common';
import { RouterLink, RouterOutlet } from "@angular/router";

@Component({
  selector: 'app-test',
  imports: [MatFormFieldModule, ReactiveFormsModule, MatInputModule, FormsModule, MatAnchor, DatePipe, JsonPipe, CommonModule, RouterOutlet, RouterLink],
  templateUrl: './test.html',
  styleUrl: './test.scss',
})
export class TestComponent {
  protected movieService = inject(MovieService);
  private fileSystemService = inject(FileSystemService);
  protected movieTitle: WritableSignal<string> = signal("");
  protected isSearchValide = computed(() => this.movieTitle().length > 3);
  protected moviesResource = this.movieService.moviesResource;
  private dialog: MatDialog = new MatDialog();

  constructor() {
    effect(() => {
      if (this.isSearchValide()) {
        console.log("recherche api démarrée pour:", this.movieTitle());
        this.movieService.searchMovie(this.movieTitle());
      }
    });
  }

  clearInputMovieTitle(): void {
    this.movieTitle.set("");
  }

  getPosterUrl(posterPath: string | null): string | null {
    return this.movieService.getPosterUrl(posterPath, 'w92');
  }

  getMovieDetails(movieId: number) {
    const dialogRef = this.dialog.open(DetailsMovie, {
      width: "600px",
      data: { id: movieId }
    });
  }

  async openFilePicker() {
    await this.fileSystemService.openFilePicker();
  }

  async openDirectoryPicker() {
    const contents = await this.fileSystemService.openDirectoryPicker();
    await this.fileSystemService.saveFile(contents);
  }

  async loadLibrary() {
    try {
      const allFiles = await this.fileSystemService.openFilePicker();
      await this.movieService.syncLocalLibrary(allFiles.sort());
      console.log(`${allFiles.length} films chargés avec succès.`);
    } catch (err) {
      console.error("Action annulée ou erreur de lecture", err);
    }
  }

  async fetchLibrary() {
    await this.movieService.fetchAndUpdateLibrary();
  }
}