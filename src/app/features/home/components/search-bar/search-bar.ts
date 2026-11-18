import {
  Component,
  signal,
  computed,
  inject,
  ViewChild,
  ElementRef,
  output,
  ChangeDetectionStrategy,
  HostListener,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MovieService } from '@services/movie';
import { TvService } from '@services/tv.service';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { SlicePipe } from '@angular/common';
import { PeopleService } from '@services/people.service';
import { NavigationService } from '@services/navigation';
import { animate } from 'motion';
import {
  MOTION_DIRECTIVES,
  MotionEasing,
  MotionPresets,
  shouldReduceMotion,
} from '../../../../directives/motion';

export type SearchTag = 'movies' | 'tv' | 'actors';

@Component({
  selector: 'app-search-bar',
  standalone: true,
  imports: [FormsModule, SlicePipe, ...MOTION_DIRECTIVES],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './search-bar.html',
  styleUrl: './search-bar.scss',
})
export class SearchBarComponent {
  @ViewChild('searchInput') searchInput!: ElementRef<HTMLInputElement>;
  @ViewChild('backdropRef') backdropRef?: ElementRef<HTMLElement>;
  @ViewChild('containerRef') containerRef?: ElementRef<HTMLElement>;
  @ViewChild('drawerRef') drawerRef?: ElementRef<HTMLElement>;
  @ViewChild('searchIconRef') searchIconRef?: ElementRef<HTMLElement>;
  @ViewChild('closeBtnRef') closeBtnRef?: ElementRef<HTMLElement>;

  private movieService = inject(MovieService);
  private tvService = inject(TvService);
  private peopleService = inject(PeopleService);
  protected navigationService = inject(NavigationService);
  protected tmdbApi = inject(TmdbApi);

  protected query = signal('');
  protected debouncedQuery = signal('');
  protected isDebouncing = signal(false);
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;

  protected isOpen = signal(false);
  protected isClosing = signal(false);
  protected isMounted = computed(() => this.isOpen() || this.isClosing());

  protected activeTags = signal<Set<SearchTag>>(new Set());

  protected readonly tags: { key: SearchTag; icon: string; label: string }[] = [
    { key: 'movies', icon: '🎬', label: 'Films' },
    { key: 'tv', icon: '📺', label: 'Séries' },
    { key: 'actors', icon: '🎭', label: 'Acteurs' },
  ];

  protected placeholder = computed(() => {
    const active = this.activeTags();
    if (active.size === 0) return 'Recherche globale…';
    const labels = this.tags.filter((t) => active.has(t.key)).map((t) => t.label);
    return `Rechercher (${labels.join(', ')})…`;
  });

  // Détermine si on cherche movies / tv / people selon les tags (vide = tous)
  protected showMovies = computed(() => {
    const t = this.activeTags();
    return t.size === 0 || t.has('movies');
  });

  protected showTv = computed(() => {
    const t = this.activeTags();
    return t.size === 0 || t.has('tv');
  });

  protected showActors = computed(() => {
    const t = this.activeTags();
    return t.size === 0 || t.has('actors');
  });

  protected movies = this.movieService.searchMoviesResource;
  protected tvShows = this.tvService.searchTvResource;
  protected people = this.peopleService.searchPeopleResource;

  protected movieResults = computed(() => this.movies.value() ?? []);
  protected tvResults = computed(() => this.tvShows.value() ?? []);
  protected peopleResults = computed(() => this.people.value() ?? []);

  protected isLoading = computed(() => {
    const q = this.query().trim();
    if (q.length < 2) return false;
    if (this.isDebouncing()) return true;
    const mLoading = this.showMovies() && this.movies.isLoading();
    const tLoading = this.showTv() && this.tvShows.isLoading();
    const pLoading = this.showActors() && this.people.isLoading();
    return mLoading || tLoading || pLoading;
  });

  protected totalResultsCount = computed(() => {
    let count = 0;
    if (this.showMovies()) count += this.movieResults().length;
    if (this.showTv()) count += this.tvResults().length;
    if (this.showActors()) count += this.peopleResults().length;
    return count;
  });

  protected hasValidQuery = computed(() => this.query().trim().length >= 2);
  protected isEmptyResults = computed(() => {
    return this.hasValidQuery() && !this.isLoading() && this.totalResultsCount() === 0;
  });

  readonly isOpenChange = output<boolean>();

  protected isActive(tag: SearchTag): boolean {
    return this.activeTags().has(tag);
  }

  protected toggleTag(tag: SearchTag): void {
    const next = new Set(this.activeTags());
    next.has(tag) ? next.delete(tag) : next.add(tag);
    this.activeTags.set(next);
  }

  @HostListener('window:keydown', ['$event'])
  protected onWindowKeydown(e: KeyboardEvent): void {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (!this.isOpen()) {
        this.open();
      } else {
        this.searchInput?.nativeElement?.focus();
      }
    } else if (e.key === 'Escape' && this.isOpen()) {
      e.preventDefault();
      this.close();
    }
  }

  protected open(): void {
    if (this.isOpen() && !this.isClosing()) return;
    this.isOpen.set(true);
    this.isClosing.set(false);
    this.isOpenChange.emit(true);

    requestAnimationFrame(() => {
      if (shouldReduceMotion()) {
        this.searchInput?.nativeElement?.focus();
        return;
      }

      if (this.backdropRef?.nativeElement) {
        animate(
          this.backdropRef.nativeElement,
          { opacity: [0, 1] },
          { duration: 0.25, ease: 'easeOut' }
        );
      }

      if (this.containerRef?.nativeElement) {
        animate(
          this.containerRef.nativeElement,
          { y: [0, -2], scale: [0.995, 1] },
          MotionPresets.springSnappy
        );
      }

      if (this.searchIconRef?.nativeElement) {
        animate(
          this.searchIconRef.nativeElement,
          { rotate: [-20, 0], scale: [0.88, 1] },
          MotionPresets.springSnappy
        );
      }

      if (this.drawerRef?.nativeElement) {
        animate(
          this.drawerRef.nativeElement,
          { opacity: [0, 1], y: [-10, 0] },
          { duration: 0.32, ease: MotionEasing.easeOutCubic }
        );
      }

      if (this.closeBtnRef?.nativeElement) {
        animate(
          this.closeBtnRef.nativeElement,
          { scale: [0, 1], rotate: [-90, 0] },
          MotionPresets.springBouncy
        );
      }

      setTimeout(() => this.searchInput?.nativeElement?.focus(), 40);
    });
  }

  protected close(): void {
    if (!this.isOpen() || this.isClosing()) return;

    if (shouldReduceMotion()) {
      this.finishClose();
      return;
    }

    this.isClosing.set(true);

    const anims: Promise<any>[] = [];

    if (this.backdropRef?.nativeElement) {
      const a = animate(
        this.backdropRef.nativeElement,
        { opacity: [1, 0] },
        { duration: 0.2, ease: 'easeIn' }
      );
      anims.push(a.finished);
    }

    if (this.containerRef?.nativeElement) {
      const a = animate(
        this.containerRef.nativeElement,
        { y: [-2, 0], scale: [1, 0.995] },
        { duration: 0.2, ease: 'easeIn' }
      );
      anims.push(a.finished);
    }

    if (this.drawerRef?.nativeElement) {
      const a = animate(
        this.drawerRef.nativeElement,
        { opacity: [1, 0], y: [0, -8] },
        { duration: 0.2, ease: 'easeIn' }
      );
      anims.push(a.finished);
    }

    Promise.all(anims).then(() => {
      this.finishClose();
    }).catch(() => {
      this.finishClose();
    });
  }

  private finishClose(): void {
    this.isOpen.set(false);
    this.isClosing.set(false);
    this.query.set('');
    this.debouncedQuery.set('');
    this.isDebouncing.set(false);
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.activeTags.set(new Set());
    this.movieService.searchQuery.set('');
    this.tvService.searchQuery.set('');
    this.peopleService.searchQuery.set('');
    this.isOpenChange.emit(false);
  }

  protected onQueryChange(value: string): void {
    this.query.set(value);
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    const trimmed = value.trim();
    if (!trimmed) {
      this.isDebouncing.set(false);
      this.debouncedQuery.set('');
      this.movieService.searchQuery.set('');
      this.tvService.searchQuery.set('');
      this.peopleService.searchQuery.set('');
      return;
    }

    this.isDebouncing.set(true);
    this.debounceTimer = setTimeout(() => {
      this.isDebouncing.set(false);
      this.debouncedQuery.set(trimmed);
      this.movieService.searchQuery.set(trimmed);
      this.tvService.searchQuery.set(trimmed);
      this.peopleService.searchQuery.set(trimmed);
    }, 220);
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      this.close();
    }
  }

  protected navigateToMovie(id: number): void {
    this.close();
    this.navigationService.navigateToMovie(id);
  }

  protected navigateToTv(id: number): void {
    this.close();
    this.navigationService.navigateToTv(id);
  }

  protected navigateToPerson(id: number): void {
    this.close();
    this.navigationService.navigateToPerson(id);
  }
}
