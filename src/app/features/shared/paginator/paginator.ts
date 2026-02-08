import { Component, input, output } from '@angular/core';
import { PageEvent, MatPaginator } from '@angular/material/paginator';
import { MatSelect, MatOption } from "@angular/material/select";

@Component({
  selector: 'app-paginator',
  imports: [MatPaginator, MatSelect, MatOption],
  templateUrl: './paginator.html',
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

  handlePageEvent(event: PageEvent) {
    this.pageChange.emit(event);
  }

  handlePageSelectChange(value: number) {
    this.pageSelectChange.emit(value - 1);
  }
}
