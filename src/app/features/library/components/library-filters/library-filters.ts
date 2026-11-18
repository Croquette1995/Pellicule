import { Component, input, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { GenreEntity } from '@models/entities/genre.entity';
import { SafeAreaDirective } from '../../../../ui';

@Component({
  selector: 'app-library-filters',
  standalone: true,
  imports: [SafeAreaDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './library-filters.html',
})
export class LibraryFiltersComponent {
  isDrawerOpen = signal(false);

  // ============ INPUTS ============
  genres = input.required<GenreEntity[]>();
  decadeButtons = input.required<number[]>();
  minYear = input.required<number>();
  maxYear = input.required<number>();
  activeFiltersCount = input.required<number>();
  filteredMoviesCount = input.required<number>();
  selectedGenreIds = input.required<number[]>();
  selectedDecades = input.required<number[]>();
  startYear = input<number | null>(null);
  endYear = input<number | null>(null);
  searchTerm = input.required<string>();

  // ============ OUTPUTS ============
  searchChange = output<string>();
  genreToggle = output<number>();
  decadeToggle = output<number>();
  startYearChange = output<number>();
  endYearChange = output<number>();
  reset = output<void>();
  removeGenre = output<number>();
  clearYears = output<void>();

  // ============ HELPERS ============
  isGenreSelected(tmdbId: number): boolean {
    return this.selectedGenreIds().includes(tmdbId);
  }

  isDecadeSelected(decade: number): boolean {
    return this.selectedDecades().includes(decade);
  }
}
