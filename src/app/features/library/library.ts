import { Component, computed, inject, signal } from '@angular/core';
import { AppDb } from '../../services/database-service';
import { MatAnchor, MatButtonModule } from '@angular/material/button';
import { UserMetadata } from '../../models/entities/user-metadata';
import { MovieEntity } from '../../models/entities/movie.entity';
import { MovieService } from '../../services/movie';
import { DatePipe } from '@angular/common';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatInput, MatInputModule } from '@angular/material/input';
import { MatSelect, MatOption } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import Fuse from 'fuse.js';
import {
  GridCardComponent,
  GridCardItem,
} from '../shared/grid-card/grid-card';
import { Paginator } from "../shared/paginator/paginator";
import { GenreEntity } from '../../models/entities/genre.entity';
import { NumberUtils } from '../../utils/number.utils';
import { Router } from '@angular/router';

@Component({
  selector: 'app-library',
  imports: [
    MatAnchor,
    MatButtonModule,
    MatPaginatorModule,
    MatInputModule,
    MatFormFieldModule,
    GridCardComponent,
    Paginator,
    MatSelect,
    MatOption
],
  templateUrl: './library.html',
  styleUrl: './library.scss',
})
export class Library {
  router : Router = inject(Router);

  resetFilters() {
    this.searchTerm.set('');
    this.selectedGenreIds.set([]);
    this.startYear.set(null);
    this.endYear.set(null);
  }

  /**
   * Services injection
   */

  databaseService: AppDb = inject(AppDb);
  public movieService = inject(MovieService);

  // Le signal initialisé à vide
  movies = signal<MovieEntity[]>([]);
  allGenres = signal<GenreEntity[]>([]);


  // Filters
  searchTerm = signal<string>('');
  selectedGenreIds = signal<number[]>([]);
  startYear = signal<number | null>(null);
  endYear = signal<number | null>(null);


  // Maps
  genresMap = computed(() => {
    const map = new Map<number, string>();
    this.allGenres().forEach(g => map.set(g.id, g.name));
    return map;
  });

  filteredMovies = computed(() => {
  let list = this.movies();
  const term = this.searchTerm();
  const selectedIds = this.selectedGenreIds();
  const startYear = this.startYear();
  const endYear = this.endYear();

  // 1. FILTRE PAR GENRE (L'index en mémoire)
  if (selectedIds.length > 0) {
    list = list.filter(movie => 
      movie.genreIds?.some(id => selectedIds.includes(id))
    );
  }

  // 2. FILTRE PAR ANNÉE
  if (startYear !== null || endYear !== null) {
    list = list.filter(movie => {
      const movieYear = movie.release_date ? new Date(movie.release_date).getFullYear() : null;
      if (movieYear === null) return false;

      if (startYear !== null && movieYear < startYear) return false;
      if (endYear !== null && movieYear > endYear) return false;
      return true;
    });
  }

  // 3. RECHERCHE TEXTUELLE (Fuse.js)
  if (!term) return list;

  const options = {
    keys: ['title'],
    threshold: 0.3,
    distance: 100,
  };

  const fuse = new Fuse(list, options);
  return fuse.search(term).map((result) => result.item);
});

  viewMode = signal<'grid' | 'table'>('grid');
  pageSize = signal(50);
  currentPage = signal(0);

  paginatedMovies = computed(() => {
    const start = this.currentPage() * this.pageSize();
    return this.filteredMovies().slice(start, start + this.pageSize());
  });

  movieCardItems = computed(() => {
  const datePipe = new DatePipe('en-US');
  const gMap = this.genresMap();

  return this.paginatedMovies().map((movie) => {
    // On récupère les noms, mais on filtre tout ce qui n'est pas une string
    const genreNames: string[] = (movie.genreIds || [])
      .map(id => gMap.get(id))
      .filter((name): name is string => !!name); // Type Guard : élimine les undefined

    return {
      id: movie.id,
      title: movie.title,
      subtitle: datePipe.transform(movie.release_date, 'yyyy') || '',
      imageUrl: this.movieService.getPosterUrl(movie.poster_path, 'w185'),
      genres: genreNames, // Là, c'est du string[] pur, TS est content !
      votes: NumberUtils.roundToTwoDecimals(movie.votes),
      data: movie,
    };
  });
});

  updateSearch(event: Event) {
    const input = event.target as HTMLInputElement;
    this.searchTerm.set(input.value);
    this.currentPage.set(0); // On reset la page dès qu'on cherche
  }

  updateStartYear(event: Event) {
    const input = event.target as HTMLInputElement;
    const value = input.value;
    this.startYear.set(value ? parseInt(value, 10) : null);
    this.currentPage.set(0); // Réinitialiser la page
  }

  updateEndYear(event: Event) {
    const input = event.target as HTMLInputElement;
    const value = input.value;
    this.endYear.set(value ? parseInt(value, 10) : null);
    this.currentPage.set(0); // Réinitialiser la page
  }

  async ngOnInit() {
    const [movieData, genreData] = await Promise.all([
      this.databaseService.movies.toArray(),
      this.databaseService.genres.toArray()
  ]);

  this.movies.set(movieData);
  this.allGenres.set(genreData);
  }

  async seeContent() {
    const contents = await this.databaseService.userMetadata
      .filter((meta) => meta.isOwned === true)
      .toArray();
    console.log('Films possédés :', contents);
  }

  handlePageEvent(e: PageEvent) {
    this.pageSize.set(e.pageSize);
    this.currentPage.set(e.pageIndex);

    // Remonte doucement en haut de la liste sans recharger
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // À remettre dans ton composant
  totalPages = computed(() =>
    Math.ceil(this.filteredMovies().length / this.pageSize())
  );

  goToPage(value: string) {
    const pageIndex = parseInt(value, 10) - 1; // On repasse en base 0 pour le signal
    const total = this.totalPages();

    if (!isNaN(pageIndex) && pageIndex >= 0 && pageIndex < total) {
      this.currentPage.set(pageIndex);
    } else {
      // Optionnel : reset l'input si la valeur est bidon
      console.warn('Page hors limites');
    }
  }

  // Génère un tableau [1, 2, 3, ..., total]
  pageList = computed(() => {
    return Array.from({ length: this.totalPages() }, (_, i) => i + 1);
  });

  handlePageSelectChange(pageIndex: number) {
    this.currentPage.set(pageIndex);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  showMovieDetails(movieId: number) {
    this.router.navigate(['/films/details', movieId]);
  }
}
