import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface PageEvent {
  pageIndex: number;
  pageSize: number;
  length: number;
}

@Component({
  selector: 'app-paginator',
  imports: [CommonModule, FormsModule],
  templateUrl: './paginator.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './paginator.scss',
})
export class Paginator {

  length = input.required<number>();
  pageSize = input.required<number>();
  pageIndex = input.required<number>();
  pageSizeOptions = input<readonly number[]>([10, 20, 50]);
  showFirstLastButtons = input<boolean>(true);
  totalPages = input.required<number>();
  pageList = input.required<number[]>();

  pageChange = output<PageEvent>();
  pageSelectChange = output<number>();

  goToPage(pageIndex: number) {
    if (pageIndex < 0 || pageIndex >= this.totalPages()) return;
    this.pageChange.emit({
      pageIndex,
      pageSize: this.pageSize(),
      length: this.length(),
    });
  }

  changePageSize(event: Event) {
    const size = Number((event.target as HTMLSelectElement).value);
    this.pageChange.emit({
      pageIndex: 0,
      pageSize: size,
      length: this.length(),
    });
  }

  handlePageSelectChange(event: Event) {
    const value = Number((event.target as HTMLSelectElement).value);
    this.pageSelectChange.emit(value - 1);
  }

  get startItem(): number {
    return this.pageIndex() * this.pageSize() + 1;
  }

  get endItem(): number {
    return Math.min((this.pageIndex() + 1) * this.pageSize(), this.length());
  }
}
