import {
  Component,
  inject,
  signal,
  input,
  computed,
  effect,
  ChangeDetectionStrategy,
} from '@angular/core';
import { SafeResourceUrl } from '@angular/platform-browser';
import { TvService } from '@services/tv.service';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { NavigationService } from '@services/navigation';
import { ToastService } from '@services/toast.service';
import { Crew } from '@models/person';
import { WatchProvider } from '../../details/components/watch-provider/watch-provider';
import { MovieCast } from '../../details/components/movie-cast/movie-cast';
import { MovieVideos } from '../../details/components/movie-videos/movie-videos';
import { TvHeroComponent } from './components/tv-hero/tv-hero';
import { TvStatsComponent } from './components/tv-stats/tv-stats';
import { TvSeasonsComponent } from './components/tv-seasons/tv-seasons';
import { TvRecommendationsComponent } from './components/tv-recommendations/tv-recommendations';
import { RatingComponent } from '../../../ui';

export type TvTab = 'overview' | 'seasons' | 'cast' | 'media';

@Component({
  selector: 'app-tv-details',
  standalone: true,
  imports: [
    WatchProvider,
    MovieCast,
    MovieVideos,
    TvHeroComponent,
    TvStatsComponent,
    TvSeasonsComponent,
    TvRecommendationsComponent,
    RatingComponent,
  ],
  templateUrl: './tv-details.html',
  styleUrl: './tv-details.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TvDetailsComponent {
  protected readonly tvService = inject(TvService);
  protected readonly tmdbApi = inject(TmdbApi);
  protected readonly navigationService = inject(NavigationService);
  private readonly toast = inject(ToastService);

  readonly id = input.required<string>();
  readonly tvId = computed(() => Number(this.id()));

  private readonly syncTvIdEffect = effect(() => {
    const nextId = this.tvId();
    this.tvService.currentTvId.set(nextId);
    this.tvService.currentSeasonNumber.set(1);
    this.activeMainTab.set('overview');
    this.activeVideoIndex.set(0);
    this.activeVideoUrl.set(null);
    this.showAllCast.set(false);
    this.showAllCrew.set(false);
  });

  // ============ ALIASES RESOURCES ============
  protected readonly tv = this.tvService.tvDetailsResource;
  protected readonly credits = this.tvService.tvCreditsResource;
  protected readonly recommendations = this.tvService.tvRecommendationsResource;
  protected readonly videos = this.tvService.tvVideosResource;
  protected readonly watchProviders = this.tvService.tvWatchProvidersResource;
  protected readonly seasonDetails = this.tvService.tvSeasonResource;
  protected readonly meta = this.tvService.tvMetadataResource;

  // Sélectionne automatiquement la première saison disponible si la saison 1 n'existe pas
  private readonly syncFirstSeasonEffect = effect(() => {
    const details = this.tv.value();
    if (!details?.seasons?.length) return;
    const currentSeason = this.tvService.currentSeasonNumber();
    const exists = details.seasons.some((s) => s.season_number === currentSeason);
    if (!exists) {
      const firstRegular = details.seasons.find((s) => s.season_number > 0);
      this.tvService.currentSeasonNumber.set(
        firstRegular ? firstRegular.season_number : details.seasons[0].season_number
      );
    }
  });

  // ============ ONGLETS LINOTYPE ============
  readonly activeMainTab = signal<TvTab>('overview');

  setMainTab(tab: TvTab): void {
    this.activeMainTab.set(tab);
  }

  selectSeason(seasonNumber: number): void {
    this.tvService.currentSeasonNumber.set(seasonNumber);
  }

  // ============ NOTATION PERSONNELLE ============
  async onRatingChange(rating: number | null): Promise<void> {
    await this.tvService.setPersonalRating(this.tvId(), rating);
    const title = this.tv.value()?.name ?? 'Série';
    if (rating !== null) {
      this.toast.show(title, `Note enregistrée : ${rating}/10`, 'ÉVALUATION');
    } else {
      this.toast.show(title, 'Note personnelle effacée.', 'ÉVALUATION');
    }
  }

  // ============ VIDÉOS ============
  readonly activeVideoIndex = signal<number>(0);
  readonly activeVideoUrl = signal<SafeResourceUrl | null>(null);

  private readonly initVideoEffect = effect(() => {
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
  readonly activeCastTab = signal<'cast' | 'crew'>('cast');
  readonly showAllCast = signal(false);
  readonly showAllCrew = signal(false);

  readonly visibleCast = computed(() => {
    const cast = this.credits.value()?.cast ?? [];
    return this.showAllCast() ? cast : cast.slice(0, 10);
  });

  private readonly CREW_PRIORITY = [
    'Directing',
    'Writing',
    'Production',
    'Music',
    'Cinematography',
    'Editing',
  ];

  readonly crewByDepartment = computed(
    (): { department: string; members: Crew[]; priority: boolean }[] => {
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

      const priorityDepts = this.CREW_PRIORITY.filter((d) => grouped.has(d));
      const otherDepts = [...grouped.keys()]
        .filter((d) => !this.CREW_PRIORITY.includes(d))
        .sort();

      return [...priorityDepts, ...otherDepts].map((dept) => ({
        department: dept,
        members: grouped.get(dept)!,
        priority: this.CREW_PRIORITY.includes(dept),
      }));
    }
  );

  readonly visibleCrewDepts = computed(() => {
    const all = this.crewByDepartment();
    return this.showAllCrew() ? all : all.filter((d) => d.priority);
  });

  readonly hiddenCrewDeptsCount = computed(
    () => this.crewByDepartment().filter((d) => !d.priority).length
  );

  // ============ NAVIGATION ============
  showTvDetails(tvId: number): void {
    this.tvService.navigateToTv(tvId);
  }
}
