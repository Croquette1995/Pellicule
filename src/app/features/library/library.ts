import { Component, inject, ChangeDetectionStrategy, TemplateRef, viewChild } from '@angular/core';
import { LibraryManager, LibraryItemViewModel } from './library.manager';
import { GenericListComponent, ColumnDef } from '../shared/generic-list/generic-list.component';
import { MediaCardComponent } from '../shared/media-card/media-card.component';
import { Paginator, PageEvent } from '../shared/paginator/paginator';
import { LibraryFiltersComponent } from './components/library-filters/library-filters';
import { BadgeComponent, ChipComponent } from '../../ui';
import { MotionStaggerDirective } from '../../directives/motion/motion-stagger.directive';
import { MotionEnterDirective } from '../../directives/motion/motion-enter.directive';

@Component({
  selector: 'app-library',
  standalone: true,
  imports: [
    GenericListComponent,
    MediaCardComponent,
    Paginator,
    LibraryFiltersComponent,
    BadgeComponent,
    ChipComponent,
    MotionStaggerDirective,
    MotionEnterDirective,
  ],
  providers: [LibraryManager],
  templateUrl: './library.html',
  styleUrl: './library.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Library {
  protected readonly manager = inject(LibraryManager);

  private readonly titleCellTpl = viewChild<TemplateRef<{ $implicit: LibraryItemViewModel }>>('titleCell');
  private readonly ratingCellTpl = viewChild<TemplateRef<{ $implicit: LibraryItemViewModel }>>('ratingCell');
  private readonly personalRatingCellTpl = viewChild<TemplateRef<{ $implicit: LibraryItemViewModel }>>('personalRatingCell');
  private readonly genresCellTpl = viewChild<TemplateRef<{ $implicit: LibraryItemViewModel }>>('genresCell');
  private readonly statusCellTpl = viewChild<TemplateRef<{ $implicit: LibraryItemViewModel }>>('statusCell');

  get columns(): ColumnDef<LibraryItemViewModel>[] {
    return [
      {
        key: 'title',
        label: 'Titre',
        sortable: true,
        cellTpl: this.titleCellTpl(),
      },
      {
        key: 'year',
        label: 'Année',
        sortable: true,
      },
      {
        key: 'votes',
        label: 'Note TMDB',
        sortable: true,
        cellTpl: this.ratingCellTpl(),
      },
      {
        key: 'personalRating',
        label: 'Ma note',
        sortable: true,
        cellTpl: this.personalRatingCellTpl(),
      },
      {
        key: 'genres',
        label: 'Genres',
        sortable: false,
        hideBelow: 'lg',
        cellTpl: this.genresCellTpl(),
      },
      {
        key: 'isOwned',
        label: 'Statut',
        sortable: false,
        cellTpl: this.statusCellTpl(),
      },
    ];
  }

  handlePageEvent(e: PageEvent): void {
    this.manager.setPageSize(e.pageSize);
    this.manager.setPage(e.pageIndex);
  }

  handlePageSelectChange(pageIndex: number): void {
    this.manager.setPage(pageIndex);
  }
}
