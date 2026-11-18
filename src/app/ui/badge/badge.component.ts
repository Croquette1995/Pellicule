import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

export type BadgeVariant = 'stamp' | 'cartouche' | 'status' | 'tag';
export type BadgeStatusType = 'owned' | 'series' | 'watchlist' | 'live' | 'neutral';

@Component({
  selector: 'ui-badge',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template #content>
      <ng-content />
    </ng-template>

    @switch (variant()) {
      @case ('stamp') {
        <div class="w-20 h-20 rounded-full border-2 border-dashed border-riso-rust flex flex-col items-center justify-center text-center p-1 transform -rotate-6 select-none shadow-xs shrink-0">
          <span class="text-[8px] font-mono tracking-widest text-riso-rust uppercase font-bold">{{ topText() }}</span>
          <span class="text-[10px] font-serifhead font-bold text-riso-clay leading-none my-0.5"><ng-container [ngTemplateOutlet]="content" /></span>
          <span class="text-[7px] font-mono text-riso-muted">{{ subText() }}</span>
        </div>
      }

      @case ('cartouche') {
        <div class="border-2 border-riso-ink px-3 py-1.5 bg-riso-sand/60 relative select-none">
          @if (topText()) {
            <div class="text-[9px] font-mono uppercase tracking-wider text-riso-muted">{{ topText() }}</div>
          }
          <div class="text-xs font-serifhead font-bold text-riso-ink"><ng-container [ngTemplateOutlet]="content" /></div>
          <!-- Repères d'angle Line-Art -->
          <div class="absolute -top-1 -left-1 w-2 h-2 border-t-2 border-l-2 border-riso-rust"></div>
          <div class="absolute -bottom-1 -right-1 w-2 h-2 border-b-2 border-r-2 border-riso-rust"></div>
        </div>
      }

      @case ('status') {
        <div
          class="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono rounded border border-riso-ink select-none"
          [class]="statusClass()"
        >
          @if (pulse()) {
            <span class="w-1.5 h-1.5 rounded-full bg-amber-300 animate-ping"></span>
          }
          <ng-container [ngTemplateOutlet]="content" />
        </div>
      }

      @case ('tag') {
        <span
          class="px-2 py-0.5 text-[9px] font-mono uppercase font-bold tracking-wider select-none"
          [class]="tagClass()"
        >
          <ng-container [ngTemplateOutlet]="content" />
        </span>
      }
    }
  `
})
export class BadgeComponent {
  readonly variant = input<BadgeVariant>('tag');
  readonly status = input<BadgeStatusType>('neutral');
  readonly topText = input<string>('ÉDITION');
  readonly subText = input<string>('ARCHIVE');
  readonly pulse = input<boolean>(false);

  protected statusClass(): string {
    switch (this.status()) {
      case 'owned':
        return 'bg-riso-rust text-white';
      case 'series':
        return 'bg-riso-clay text-white';
      case 'watchlist':
        return 'bg-riso-sand text-riso-ink';
      case 'live':
        return 'bg-riso-clay text-white';
      default:
        return 'bg-riso-sand/70 text-riso-ink';
    }
  }

  protected tagClass(): string {
    switch (this.status()) {
      case 'owned':
        return 'bg-riso-paper text-riso-ink border border-riso-ink shadow-xs';
      case 'series':
        return 'bg-riso-rust text-white border border-riso-clay';
      case 'watchlist':
        return 'bg-riso-sand text-riso-clay border border-riso-clay/40';
      default:
        return 'bg-riso-sand/80 text-riso-ink border border-riso-ink/40';
    }
  }
}
