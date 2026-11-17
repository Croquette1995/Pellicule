import { Component, inject, ChangeDetectionStrategy, TemplateRef, viewChild } from '@angular/core';
import { LibraryManager, MovieItemViewModel } from './library.manager';
import { GenericListComponent, ColumnDef } from '../shared/generic-list/generic-list.component';
import { MediaCardComponent } from '../shared/media-card/media-card.component';
import { Paginator, PageEvent } from '../shared/paginator/paginator';
import { LibraryFiltersComponent } from './components/library-filters/library-filters';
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

  // Template personnalisé pour la cellule Affiche + Titre dans le tableau Desktop
  private readonly titleCellTpl = viewChild<TemplateRef<{ $implicit: MovieItemViewModel }>>('titleCell');
  private readonly ratingCellTpl = viewChild<TemplateRef<{ $implicit: MovieItemViewModel }>>('ratingCell');
  private readonly genresCellTpl = viewChild<TemplateRef<{ $implicit: MovieItemViewModel }>>('genresCell');
  private readonly statusCellTpl = viewChild<TemplateRef<{ $implicit: MovieItemViewModel }>>('statusCell');

  get columns(): ColumnDef<MovieItemViewModel>[] {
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
        label: 'Note',
        sortable: true,
        cellTpl: this.ratingCellTpl(),
      },
      {
        key: 'genres',
        label: 'Genres',
        sortable: false,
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
