import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

export interface GridCardItem {
  id: any;
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
  genres?: string[];
  votes?: number;
  data: any;
}

@Component({
  selector: 'app-grid-card',
  standalone: true,
  imports: [],
  templateUrl: './grid-card.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./grid-card.scss'],
})
export class GridCardComponent {
  items = input.required<GridCardItem[]>();
  itemClicked = output<GridCardItem>();

  onItemClick(item: GridCardItem) {
    this.itemClicked.emit(item);
  }
}
