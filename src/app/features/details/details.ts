import { Component, inject, signal, input, computed, effect, ChangeDetectionStrategy } from '@angular/core';
import { MovieService } from '@services/movie';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { DatePipe } from '@angular/common';
import { PersonDetails, Crew } from '@models/person';
import { SafeResourceUrl } from '@angular/platform-browser';
import { WatchProvider } from './components/watch-provider/watch-provider';
import { MovieStatus } from '../shared/movie-status/movie-status';
import { MovieHero } from './components/movie-hero/movie-hero';
import { MovieStats } from './components/movie-stats/movie-stats';
import { MovieVideos } from './components/movie-videos/movie-videos';
import { MovieCast } from './components/movie-cast/movie-cast';
import {MovieRecommendations} from './components/movie-recommendations/movie-recommendations';
import {GenreBadgesComponent} from '../shared/genre-badges/genre-badges';
import {NavigationService} from '@services/navigation';
import {ToastService} from '@services/toast.service';
import {RatingComponent, SafeAreaDirective} from '../../ui';
import {MovieDiarySectionComponent} from './components/movie-diary-section/movie-diary-section';

export type MovieTab = 'overview' | 'cast' | 'media' | 'recommendations';

@Component({
  selector: 'app-details',
  standalone: true,
  imports: [
    DatePipe,
    WatchProvider, MovieStatus,
    MovieHero, MovieStats,
    MovieVideos, MovieCast,
    MovieRecommendations,
    RatingComponent,
    SafeAreaDirective,
    MovieDiarySectionComponent
  ],
  templateUrl: './details.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './details.scss',
})
export class DetailsComponent {
  protected movieService = inject(MovieService);
  protected tmdbApi = inject(TmdbApi);
  protected navigationService = inject(NavigationService);
  private readonly toast = inject(ToastService);

  id = input.required<string>();
  movieId = computed(() => Number(this.id()));

  private syncMovieId = effect(() => {
    this.movieService.currentMovieId.set(this.movieId());
  });

  // ============ ALIASES RESOURCES ============
  protected movie = this.movieService.movieDetailsResource;
  protected credits = this.movieService.movieCreditsResource;
  protected recommendations = this.movieService.movieRecommendationsResource;
  protected videos = this.movieService.movieVideosResource;
  protected watchProviders = this.movieService.watchProvidersResource;
  protected watchLogs = this.movieService.movieWatchLogsResource;

  // ============ VIDÉOS ============
  activeVideoIndex = signal<number>(0);
  activeVideoUrl = signal<SafeResourceUrl | null>(null);

  private initVideoEffect = effect(() => {
    if (!this.videos.hasValue()) return;
    const v = this.videos.value();
    if (v && v.length > 0 && this.activeVideoUrl() === null) {
      this.activeVideoUrl.set(this.tmdbApi.getSafeVideoUrl(v[0].key));
    }
  });

  selectVideo(index: number): void {
    if (index === this.activeVideoIndex()) return;
    this.activeVideoUrl.set(null);
    this.activeVideoIndex.set(index);
    setTimeout(() => {
      const v = this.videos.value();
      if (v?.[index]) {
        this.activeVideoUrl.set(this.tmdbApi.getSafeVideoUrl(v[index].key));
      }
    }, 50);
  }

  // ============ CASTING ============
  activeTab = signal<'cast' | 'crew'>('cast');
  showAllCast = signal(false);
  showAllCrew = signal(false);

  visibleCast = computed(() => {
    const cast = this.credits.value()?.cast ?? [];
    return this.showAllCast() ? cast : cast.slice(0, 10);
  });

  private readonly CREW_PRIORITY = [
    'Directing', 'Writing', 'Production',
    'Music', 'Cinematography', 'Editing'
  ];

  crewByDepartment = computed((): { department: string; members: Crew[]; priority: boolean }[] => {
    const crew = this.credits.value()?.crew ?? [];
    if (!crew.length) return [];

    const deduped = new Map<string, Crew>();
    for (const member of crew) {
      const key = `${member.id}-${member.department}`;
      if (deduped.has(key)) {
        const existing = deduped.get(key)!;
        deduped.set(key, { ...existing, job: `${existing.job}, ${member.job}` });
      } else {
        deduped.set(key, { ...member });
      }
    }

    const grouped = new Map<string, Crew[]>();
    for (const member of deduped.values()) {
      if (!grouped.has(member.department)) grouped.set(member.department, []);
      grouped.get(member.department)!.push(member);
    }

    const priorityDepts = this.CREW_PRIORITY.filter(d => grouped.has(d));
    const otherDepts = [...grouped.keys()]
      .filter(d => !this.CREW_PRIORITY.includes(d)).sort();

    return [...priorityDepts, ...otherDepts].map(dept => ({
      department: dept,
      members: grouped.get(dept)!,
      priority: this.CREW_PRIORITY.includes(dept),
    }));
  });

  visibleCrewDepts = computed(() => {
    const all = this.crewByDepartment();
    return this.showAllCrew() ? all : all.filter(d => d.priority);
  });

  hiddenCrewDeptsCount = computed(() =>
    this.crewByDepartment().filter(d => !d.priority).length
  );

  // ============ MODAL ACTEUR ============
  selectedActor = signal<PersonDetails | null>(null);
  isLoadingActorDetail = signal(false);

  async openActorDetail(actorId: number): Promise<void> {
    this.isLoadingActorDetail.set(true);
    try {
      const details = await this.movieService.getPersonDetails(actorId);
      this.selectedActor.set(details);
    } finally {
      this.isLoadingActorDetail.set(false);
    }
  }

  closeActorDetail(): void {
    this.selectedActor.set(null);
  }

  // ============ NOTATION PERSONNELLE ============
  async onRatingChange(rating: number | null): Promise<void> {
    try {
      await this.movieService.setPersonalRating(this.movieId(), rating);
    } catch {
      this.toast.show('Erreur', "Impossible d'enregistrer votre note.", 'ÉVALUATION', 'error');
    }
  }

  // ============ NAVIGATION ============
  showMovieDetails(movieId: number): void {
    this.movieService.navigateToMovie(movieId);
  }


  activeMainTab = signal<MovieTab>('overview');

  // Méthode pour changer d'onglet
  setMainTab(tab: MovieTab): void {
    this.activeMainTab.set(tab);
  }
}
