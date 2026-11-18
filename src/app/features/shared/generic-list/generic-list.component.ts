import { Component, input, output, TemplateRef, ChangeDetectionStrategy } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MotionStaggerDirective } from '../../../directives/motion/motion-stagger.directive';
import { MotionEnterDirective } from '../../../directives/motion/motion-enter.directive';

export type SortDirection = 'asc' | 'desc' | null;

export interface ColumnDef<T> {
  key: keyof T;
  label: string;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  hideBelow?: 'lg' | 'xl';
  cellTpl?: TemplateRef<{ $implicit: T }>;
}

@Component({
  selector: 'app-generic-list',
  standalone: true,
  imports: [NgTemplateOutlet, MotionStaggerDirective, MotionEnterDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (vm().isLoading) {
      <div appMotionEnter variant="fade" class="flex flex-col items-center justify-center p-12 bg-riso-sand/30 border border-dashed border-riso-ink/30 gap-3 text-riso-muted">
        <!-- Bobine tournante Line-Art -->
        <svg class="w-8 h-8 text-riso-rust animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
          <circle cx="12" cy="12" r="9"/>
          <circle cx="12" cy="12" r="3"/>
          <path d="M12 3v6M12 15v6M3 12h6M15 12h6"/>
        </svg>
        <span class="text-xs font-mono uppercase tracking-wider">{{ loadingMessage() }}</span>
      </div>
    } @else if (vm().data.length === 0) {
      <div appMotionEnter variant="scale" class="flex flex-col items-center justify-center p-12 bg-riso-sand/40 border border-dashed border-riso-ink/40 text-center gap-2">
        <div class="w-10 h-10 border border-riso-ink/40 rounded-full flex items-center justify-center text-riso-rust text-lg font-mono mb-1">
          ∅
        </div>
        <p class="font-serifhead font-bold text-base text-riso-ink">{{ emptyMessage() }}</p>
        <p class="font-editorial italic text-xs text-riso-muted">Aucune notice enregistrée selon ces critères.</p>
      </div>
    } @else {
      <!-- ======================================================== -->
      <!-- 1. VUE DESKTOP (Feuilletoir Registre d'Imprimerie)       -->
      <!-- ======================================================== -->
      <div class="hidden md:block overflow-x-auto bg-riso-paper border border-riso-ink shadow-line-art-sm">
        <table class="w-full text-left text-xs whitespace-nowrap">
          <thead class="bg-riso-sand/70 border-b-2 border-riso-ink text-[11px] font-mono font-bold tracking-wider text-riso-ink uppercase">
            <tr>
              @for (col of columns(); track col.key) {
                <th
                  class="px-2.5 lg:px-4 py-3 select-none"
                  [class.cursor-pointer]="col.sortable"
                  [class.text-right]="col.align === 'right'"
                  [class.text-center]="col.align === 'center'"
                  [class.hidden]="!!col.hideBelow"
                  [class.lg:table-cell]="col.hideBelow === 'lg'"
                  [class.xl:table-cell]="col.hideBelow === 'xl'"
                  (click)="col.sortable && sortChange.emit(col.key)"
                >
                  <div
                    class="inline-flex items-center gap-1.5"
                    [class.justify-end]="col.align === 'right'"
                    [class.justify-center]="col.align === 'center'"
                  >
                    <span>{{ col.label }}</span>
                    @if (col.sortable && vm().sortColumn === col.key) {
                      <span class="text-xs text-riso-rust font-bold">
                        {{ vm().sortDirection === 'asc' ? '▲' : '▼' }}
                      </span>
                    }
                  </div>
                </th>
              }
              @if (actionsTpl()) {
                <th class="px-2.5 lg:px-4 py-3 text-right font-mono font-bold uppercase tracking-wider text-riso-ink">Actions</th>
              }
            </tr>
          </thead>
          <tbody
            class="divide-y divide-riso-ink/20"
            appMotionStagger
            selector="tr"
            [trigger]="vm().data"
          >
            @for (item of vm().data; track item.id) {
              <tr class="hover:bg-riso-sand/40 transition-colors">
                @for (col of columns(); track col.key) {
                  <td
                    class="px-2.5 lg:px-4 py-2.5 text-riso-ink font-sans"
                    [class.text-right]="col.align === 'right'"
                    [class.text-center]="col.align === 'center'"
                    [class.hidden]="!!col.hideBelow"
                    [class.lg:table-cell]="col.hideBelow === 'lg'"
                    [class.xl:table-cell]="col.hideBelow === 'xl'"
                  >
                    @if (col.cellTpl) {
                      <ng-container *ngTemplateOutlet="col.cellTpl; context: { $implicit: item }" />
                    } @else {
                      {{ item[col.key] }}
                    }
                  </td>
                }
                @if (actionsTpl()) {
                  <td class="px-2.5 lg:px-4 py-2.5 text-right">
                    <ng-container *ngTemplateOutlet="actionsTpl()!; context: { $implicit: item }" />
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>

      <!-- ======================================================== -->
      <!-- 2. VUE MOBILE (Cartes tactiles 60 FPS)                   -->
      <!-- ======================================================== -->
      <div
        class="flex flex-col gap-3 md:hidden"
        appMotionStagger
        selector="> div"
        [trigger]="vm().data"
      >
        @for (item of vm().data; track item.id) {
          <div class="transition-transform active:scale-[0.99] touch-manipulation">
            <ng-container *ngTemplateOutlet="cardTpl(); context: { $implicit: item }" />
          </div>
        }
      </div>
    }
  `
})
export class GenericListComponent<T extends { id: string | number }> {
  readonly vm = input.required<{
    data: T[];
    isLoading: boolean;
    sortColumn: any;
    sortDirection: any;
    totalCount: number;
  }>();

  readonly columns = input.required<ColumnDef<T>[]>();
  readonly cardTpl = input.required<TemplateRef<{ $implicit: T }>>();
  readonly actionsTpl = input<TemplateRef<{ $implicit: T }>>();
  readonly emptyMessage = input<string>('Aucun élément trouvé.');
  readonly loadingMessage = input<string>('Chargement des notices...');

  readonly sortChange = output<keyof T>();
}
