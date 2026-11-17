import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

export type GenreBadgeVariant = 'pastel-pill' | 'neutral-chip';

export interface Genre {
  id: number;
  name: string;
}

const PASTEL_PALETTE = [
  { bg: 'bg-violet-200  dark:bg-violet-900/60', text: 'text-violet-900 dark:text-violet-100' },
  { bg: 'bg-emerald-200 dark:bg-emerald-900/60', text: 'text-emerald-900 dark:text-emerald-100' },
  { bg: 'bg-orange-200  dark:bg-orange-900/60',  text: 'text-orange-900  dark:text-orange-100'  },
  { bg: 'bg-amber-200   dark:bg-amber-900/60',   text: 'text-amber-900   dark:text-amber-200'   },
  { bg: 'bg-sky-200     dark:bg-sky-900/60',     text: 'text-sky-900     dark:text-sky-100'     },
  { bg: 'bg-rose-200    dark:bg-rose-900/60',    text: 'text-rose-900    dark:text-rose-100'    },
  { bg: 'bg-teal-200    dark:bg-teal-900/60',    text: 'text-teal-900    dark:text-teal-100'    },
  { bg: 'bg-fuchsia-200 dark:bg-fuchsia-900/60', text: 'text-fuchsia-900 dark:text-fuchsia-100' },
];

@Component({
  selector: 'app-genre-badges',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './genre-badges.html',
})
export class GenreBadgesComponent {
  @Input() genres: Genre[] = [];
  @Input() variant: GenreBadgeVariant = 'pastel-pill';

  paletteAt(index: number) {
    return PASTEL_PALETTE[index % PASTEL_PALETTE.length];
  }
}
