import { Component, inject, input, output, ChangeDetectionStrategy } from '@angular/core';
import { Credits, Crew } from '@models/person';
import { TmdbApi } from '@services/api/tmdb-api.service';

@Component({
  selector: 'app-movie-cast',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './movie-cast.html',
})
export class MovieCast {
  credits = input<Credits | null>(null);
  visibleCast = input.required<any[]>();
  visibleCrewDepts = input.required<{ department: string; members: Crew[]; priority: boolean }[]>();
  activeTab = input.required<'cast' | 'crew'>();
  showAllCast = input.required<boolean>();
  hiddenCrewDeptsCount = input.required<number>();


  tabChange = output<'cast' | 'crew'>();
  actorClicked = output<number>();
  showAllCastChange = output<void>();
  showAllCrewChange = output<void>();

  protected tmdbApi = inject(TmdbApi);
}
