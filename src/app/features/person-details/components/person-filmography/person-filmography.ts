import {
  Component,
  input,
  signal,
  inject,
  computed,
  ElementRef,
  viewChild,
  afterNextRender,
  ChangeDetectionStrategy
} from '@angular/core';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { MovieService } from '@services/movie';
import { PersonMovieCredit } from '@models/person';
import { MediaCardComponent } from '../../../shared/media-card/media-card.component';
import { toMediaCardFromMovie } from '@models/media-card.model';

@Component({
  selector: 'app-person-filmography',
  standalone: true,
  imports: [MediaCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './person-filmography.html',
})
export class PersonFilmographyComponent {
  protected tmdbApi = inject(TmdbApi);
  protected movieService = inject(MovieService);

  movies = input.required<PersonMovieCredit[]>();

  protected viewMode = signal<'grid' | 'list'>('grid');
  protected toggleVisible = signal(true);
  protected toggleRef = viewChild<ElementRef>('toggleRef');

  readonly movieCards = computed(() => {
    const metaMap = this.movieService.allMetadataMap();
    return this.movies().map(m => {
      const posterUrl = this.tmdbApi.getPosterUrl(m.poster_path, 'w185');
      const meta = metaMap.get(m.id);
      return toMediaCardFromMovie(
        m,
        undefined,
        { isOwned: meta?.isOwned ?? false, isWatched: meta?.isWatched ?? false },
        posterUrl
      );
    });
  });

  constructor() {
    afterNextRender(() => {
      const observer = new IntersectionObserver(
        ([entry]) => this.toggleVisible.set(entry.isIntersecting),
        { threshold: 0 }
      );
      const el = this.toggleRef()?.nativeElement;
      if (el) observer.observe(el);
    });
  }
}
