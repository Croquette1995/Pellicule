import {
  Component,
  input,
  output,
  TemplateRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MediaCardItem } from '@models/media-card.model';
import { MotionPressDirective } from '../../../directives/motion/motion-press.directive';

export type MediaCardVariant = 'poster' | 'row' | 'compact';

@Component({
  selector: 'app-media-card',
  standalone: true,
  imports: [NgTemplateOutlet, MotionPressDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (variant() === 'poster') {
      <!-- ======================================================== -->
      <!-- VARIANTE 1 : PLANCHE-CONTACT 35MM (Grille / Carrousel)   -->
      <!-- ======================================================== -->
      <article
        class="group relative flex flex-col justify-between w-full h-full bg-riso-paper border border-riso-ink/80 hover:border-riso-rust p-3.5 transition-all duration-300 shadow-sm hover:shadow-line-art select-none"
        [class.cursor-pointer]="clickable()"
        [class.touch-manipulation]="clickable()"
        appMotionPress
        [disabled]="!clickable()"
        (click)="onCardClick()"
      >
        <!-- En-tête Planche-Contact avec perforations 35mm -->
        <div class="relative bg-riso-sand/70 p-2 border border-riso-ink/40 mb-3 group-hover:border-riso-rust transition-colors">
          <div class="flex justify-between items-center px-1 pb-1 mb-1 border-b border-riso-ink/20">
            <div class="flex gap-1">
              <span class="w-1.5 h-2 rounded-xs border border-riso-ink/50 bg-riso-paper"></span>
              <span class="w-1.5 h-2 rounded-xs border border-riso-ink/50 bg-riso-paper"></span>
            </div>
            <span class="text-[9px] font-mono text-riso-muted tracking-tight truncate max-w-[80px]">
              {{ item().subtitle || '35MM' }}
            </span>
            <div class="flex gap-1">
              <span class="w-1.5 h-2 rounded-xs border border-riso-ink/50 bg-riso-paper"></span>
              <span class="w-1.5 h-2 rounded-xs border border-riso-ink/50 bg-riso-paper"></span>
            </div>
          </div>

          <!-- Image cadrage film -->
          <div class="aspect-[2/3] overflow-hidden relative border border-riso-ink/30 bg-black/10">
            @if (item().imageUrl) {
              <img
                [src]="item().imageUrl"
                [alt]="item().title"
                class="w-full h-full object-cover filter contrast-105 saturate-[0.9] group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
              <div class="absolute inset-0 bg-riso-rust/5 mix-blend-multiply pointer-events-none"></div>
            } @else {
              <div class="w-full h-full flex flex-col items-center justify-center gap-2 p-3 text-riso-muted/60 text-center">
                @if (item().type === 'person') {
                  <i class="fa-solid fa-user text-3xl"></i>
                } @else if (item().type === 'tv') {
                  <i class="fa-solid fa-tv text-3xl"></i>
                } @else {
                  <i class="fa-solid fa-film text-3xl"></i>
                }
                <span class="text-[11px] font-mono leading-tight line-clamp-2">{{ item().title }}</span>
              </div>
            }

            <!-- Tampons rétro d'état -->
            @if (item().isOwned || item().isWatched) {
              <div class="absolute bottom-1.5 left-1.5 flex flex-col gap-1">
                @if (item().isOwned) {
                  <span class="px-1.5 py-0.5 text-[8px] font-mono uppercase font-bold tracking-wider bg-riso-paper text-riso-ink border border-riso-ink shadow-xs">
                    COPIE PHYSIQUE
                  </span>
                }
                @if (item().isWatched) {
                  <span class="px-1.5 py-0.5 text-[8px] font-mono uppercase font-bold tracking-wider bg-riso-rust text-white border border-riso-clay">
                    VISIONNÉ
                  </span>
                }
              </div>
            }
          </div>
        </div>

        <!-- Typographie Gazette & Séparateur -->
        <div class="space-y-1.5 flex-1 flex flex-col justify-between">
          <div>
            <h3
              class="font-serifhead font-bold text-sm sm:text-base text-riso-ink leading-tight line-clamp-2 group-hover:text-riso-rust transition-colors"
              [title]="item().title"
            >
              {{ item().title }}
            </h3>

            <div class="w-8 h-[1.5px] bg-riso-rust my-1.5"></div>

            @if (item().overview) {
              <p class="text-xs font-editorial italic text-riso-ink/80 leading-relaxed line-clamp-2">
                « {{ item().overview }} »
              </p>
            }
          </div>

          <!-- Puces de genres -->
          @if (item().badges && item().badges!.length > 0) {
            <div class="flex flex-wrap gap-1 mt-1">
              @for (b of item().badges!.slice(0, 2); track b) {
                <span class="inline-flex items-center gap-0.5 px-1.5 py-0.2 border border-dashed border-riso-ink/40 text-[9px] font-mono bg-riso-sand/40 text-riso-clay">
                  ✦ {{ b }}
                </span>
              }
            </div>
          }

          <!-- Bas de fiche / Ticket coupon -->
          <div class="mt-2 pt-2 border-t border-dashed border-riso-ink/40 text-[10px] font-mono flex flex-wrap items-center justify-between gap-1.5 text-riso-muted min-w-0">
            <div class="flex flex-wrap items-center gap-1.5 min-w-0">
              @if (item().rating) {
                <div class="flex items-center gap-1">
                  <span class="text-riso-rust font-bold">★ {{ item().rating }}</span>
                  <span class="text-[8px] opacity-70">/10</span>
                </div>
              } @else {
                <span>—</span>
              }

              @if (item().personalRating !== null && item().personalRating !== undefined) {
                <span
                  class="inline-flex items-center gap-1 px-1.5 py-0.5 bg-riso-sand border border-riso-ink/50 text-riso-ink font-bold text-[9px]"
                  title="Ma note personnelle"
                >
                  <svg class="w-2.5 h-2.5 text-riso-rust shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/>
                  </svg>
                  <span>{{ item().personalRating }}/10</span>
                </span>
              }
            </div>

            @if (actionsTpl()) {
              <div class="min-w-0 max-w-full ml-auto" (click)="$event.stopPropagation()">
                <ng-container *ngTemplateOutlet="actionsTpl()!; context: { $implicit: item() }" />
              </div>
            }
          </div>
        </div>
      </article>

    } @else if (variant() === 'row') {
      <!-- ======================================================== -->
      <!-- VARIANTE 2 : FICHE D'INVENTAIRE / LIGNE (Search & List)  -->
      <!-- ======================================================== -->
      <article
        class="group flex flex-row items-stretch w-full bg-riso-paper border border-riso-ink/80 hover:border-riso-rust shadow-sm hover:shadow-line-art-sm overflow-hidden transition-all duration-200 select-none"
        [class.cursor-pointer]="clickable()"
        [class.touch-manipulation]="clickable()"
        appMotionPress
        [disabled]="!clickable()"
        (click)="onCardClick()"
      >
        <!-- Affiche latérale encadrée -->
        <div class="relative w-20 sm:w-28 shrink-0 aspect-[2/3] bg-riso-sand border-r border-riso-ink/40 overflow-hidden">
          @if (item().imageUrl) {
            <img
              [src]="item().imageUrl"
              [alt]="item().title"
              class="w-full h-full object-cover filter contrast-105 saturate-[0.9] group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          } @else {
            <div class="w-full h-full flex items-center justify-center text-riso-muted/50 text-xl">
              <i class="fa-solid fa-film"></i>
            </div>
          }
        </div>

        <!-- Corps de fiche d'inventaire -->
        <div class="flex flex-col justify-between flex-1 p-3 gap-2 min-w-0">
          <div>
            <div class="flex flex-wrap items-start justify-between gap-2 min-w-0">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono text-riso-muted">
                  @if (item().subtitle) {
                    <span>{{ item().subtitle }}</span>
                    <span>•</span>
                  }
                  @if (item().rating) {
                    <span class="text-riso-rust font-bold">★ {{ item().rating }}</span>
                  }
                  @if (item().personalRating !== null && item().personalRating !== undefined) {
                    <span
                      class="inline-flex items-center gap-1 px-1.5 py-0.2 bg-riso-sand border border-riso-ink/50 text-riso-ink font-bold text-[9px]"
                      title="Ma note personnelle"
                    >
                      <svg class="w-2.5 h-2.5 text-riso-rust shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/>
                      </svg>
                      <span>{{ item().personalRating }}/10</span>
                    </span>
                  }
                </div>

                <h3 class="font-serifhead font-bold text-sm sm:text-base text-riso-ink truncate group-hover:text-riso-rust transition-colors mt-0.5">
                  {{ item().title }}
                </h3>
              </div>

              <!-- Statuts d'archivage -->
              <div class="flex flex-wrap items-center gap-1 shrink-0">
                @if (item().isOwned) {
                  <span class="px-2 py-0.5 text-[9px] font-mono uppercase font-bold bg-riso-paper text-riso-ink border border-riso-ink">
                    POSSÉDÉ
                  </span>
                }
                @if (item().isWatched) {
                  <span class="px-2 py-0.5 text-[9px] font-mono uppercase font-bold bg-riso-rust text-white border border-riso-clay">
                    VU
                  </span>
                }
              </div>
            </div>

            @if (item().overview) {
              <p class="text-xs font-editorial italic text-riso-ink/80 line-clamp-2 leading-relaxed mt-1">
                « {{ item().overview }} »
              </p>
            }
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-dashed border-riso-ink/20 min-w-0">
            <!-- Badges -->
            <div class="flex flex-wrap gap-1 min-w-0">
              @if (item().badges && item().badges!.length > 0) {
                @for (b of item().badges!.slice(0, 3); track b) {
                  <span class="px-1.5 py-0.2 border border-dashed border-riso-ink/40 text-[9px] font-mono text-riso-clay bg-riso-sand/40">
                    ✦ {{ b }}
                  </span>
                }
              }
            </div>

            <!-- Actions Desktop / Mobile -->
            @if (actionsTpl()) {
              <div class="flex flex-wrap items-center gap-1.5 max-w-full ml-auto" (click)="$event.stopPropagation()">
                <ng-container *ngTemplateOutlet="actionsTpl()!; context: { $implicit: item() }" />
              </div>
            }
          </div>
        </div>
      </article>

    } @else {
      <!-- ======================================================== -->
      <!-- VARIANTE 3 : COMPACT (Pour listes denses & tiroirs)      -->
      <!-- ======================================================== -->
      <article
        class="group flex items-center gap-3 w-full p-2 bg-riso-paper border border-riso-ink/60 hover:border-riso-rust shadow-xs transition-all duration-150 select-none"
        [class.cursor-pointer]="clickable()"
        appMotionPress
        [disabled]="!clickable()"
        (click)="onCardClick()"
      >
        <div class="w-9 h-12 shrink-0 border border-riso-ink/40 overflow-hidden bg-riso-sand">
          @if (item().imageUrl) {
            <img [src]="item().imageUrl" [alt]="item().title" class="w-full h-full object-cover" />
          } @else {
            <div class="w-full h-full flex items-center justify-center text-riso-muted/40 text-xs">
              <i class="fa-solid fa-film"></i>
            </div>
          }
        </div>
        <div class="flex-1 min-w-0">
          <h4 class="text-xs font-serifhead font-bold text-riso-ink truncate group-hover:text-riso-rust transition-colors">{{ item().title }}</h4>
          <p class="text-[10px] font-mono text-riso-muted truncate">{{ item().subtitle }}</p>
        </div>
        @if (actionsTpl()) {
          <div class="shrink-0" (click)="$event.stopPropagation()">
            <ng-container *ngTemplateOutlet="actionsTpl()!; context: { $implicit: item() }" />
          </div>
        }
      </article>
    }
  `
})
export class MediaCardComponent {
  readonly item = input.required<MediaCardItem>();
  readonly variant = input<MediaCardVariant>('poster');
  readonly clickable = input<boolean>(true);
  readonly actionsTpl = input<TemplateRef<{ $implicit: MediaCardItem }>>();

  readonly cardClick = output<MediaCardItem>();

  onCardClick(): void {
    if (this.clickable()) {
      this.cardClick.emit(this.item());
    }
  }
}
