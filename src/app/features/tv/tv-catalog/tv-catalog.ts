import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { TvCatalogManager } from './tv-catalog.manager';
import { MediaCardComponent } from '../../shared/media-card/media-card.component';
import { Paginator, PageEvent } from '../../shared/paginator/paginator';
import { BadgeComponent } from '../../../ui';
import { MotionEnterDirective } from '../../../directives/motion/motion-enter.directive';
import { MotionStaggerDirective } from '../../../directives/motion/motion-stagger.directive';

@Component({
  selector: 'app-tv-catalog',
  standalone: true,
  imports: [
    MediaCardComponent,
    Paginator,
    BadgeComponent,
    MotionEnterDirective,
    MotionStaggerDirective,
  ],
  providers: [TvCatalogManager],
  templateUrl: './tv-catalog.html',
  styleUrl: './tv-catalog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TvCatalogComponent {
  protected readonly manager = inject(TvCatalogManager);

  handlePageEvent(e: PageEvent): void {
    this.manager.setPage(e.pageIndex);
  }

  handlePageSelectChange(pageIndex: number): void {
    this.manager.setPage(pageIndex);
  }
}
