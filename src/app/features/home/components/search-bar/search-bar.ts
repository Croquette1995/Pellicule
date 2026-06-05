import {Component, signal, computed, inject, ViewChild, ElementRef, output, ChangeDetectionStrategy} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MovieService } from '@services/movie';
import { TmdbApi } from '@services/api/tmdb-api.service';
import {SlicePipe} from '@angular/common';
import {PeopleService} from '@services/people.service';
import {NavigationService} from '@services/navigation';

export type SearchTag = 'movies' | 'actors';

@Component({
  selector: 'app-search-bar',
  standalone: true,
  imports: [FormsModule, SlicePipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './search-bar.html',
})
export class SearchBarComponent {
  @ViewChild('searchInput') searchInput!: ElementRef<HTMLInputElement>;

  private movieService = inject(MovieService);
  private peopleService = inject(PeopleService);
  protected navigationService = inject(NavigationService);
  protected tmdbApi = inject(TmdbApi);

  protected query = signal('');
  protected isOpen = signal(false);
  protected activeTags = signal<Set<SearchTag>>(new Set());

  protected readonly tags: { key: SearchTag; icon: string; label: string }[] = [
    { key: 'movies', icon: '🎬', label: 'Films' },
    { key: 'actors', icon: '🎭', label: 'Acteurs' },
  ];

  protected placeholder = computed(() => {
    const active = this.activeTags();
    if (active.size === 0)                              return 'Recherche globale…';
    if (active.has('movies') && active.has('actors'))  return 'Films, acteurs…';
    if (active.has('movies'))                          return 'Rechercher un film…';
    return 'Rechercher un acteur…';
  });

  // Détermine si on cherche movies / people selon les tags (vide = les deux)
  protected showMovies = computed(() => {
    const t = this.activeTags();
    return t.size === 0 || t.has('movies');
  });

  protected showActors = computed(() => {
    const t = this.activeTags();
    return t.size === 0 || t.has('actors');
  });

  protected movies = this.movieService.searchMoviesResource;
  protected people = this.peopleService.searchPeopleResource;

  protected isActive(tag: SearchTag): boolean {
    return this.activeTags().has(tag);
  }

  protected toggleTag(tag: SearchTag): void {
    const next = new Set(this.activeTags());
    next.has(tag) ? next.delete(tag) : next.add(tag);
    this.activeTags.set(next);
  }

  readonly isOpenChange = output<boolean>();

  protected open(): void {
    this.isOpen.set(true);
    this.isOpenChange.emit(true);
  }

  protected close(): void {
    this.isOpen.set(false);
    this.query.set('');
    this.activeTags.set(new Set());
    this.movieService.searchQuery.set('');
    this.peopleService.searchQuery.set('');
    this.isOpenChange.emit(false);

  }

  protected onQueryChange(value: string): void {
    this.query.set(value);
    this.movieService.searchQuery.set(value);
    this.peopleService.searchQuery.set(value);
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape') this.close();
  }
}
