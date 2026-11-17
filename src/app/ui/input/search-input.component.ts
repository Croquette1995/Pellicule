import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'ui-search-input',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative flex items-center w-full">
      <div class="absolute left-3 text-riso-rust pointer-events-none flex items-center justify-center">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
        </svg>
      </div>

      <input
        type="text"
        [value]="value()"
        [placeholder]="placeholder()"
        (input)="onInput($event)"
        (focus)="focused.emit()"
        (blur)="blurred.emit()"
        (keydown.enter)="submitted.emit(value())"
        class="w-full bg-riso-sand/70 border border-riso-ink pl-9 pr-16 py-2 text-xs font-mono text-riso-ink placeholder:text-riso-muted focus:outline-none focus:ring-1 focus:ring-riso-rust focus:bg-riso-paper transition shadow-line-art-sm"
      />

      <div class="absolute right-2.5 flex items-center gap-1.5">
        @if (value()) {
          <button
            type="button"
            (click)="cleared.emit()"
            class="text-riso-muted hover:text-riso-rust text-xs font-mono px-1 cursor-pointer"
            title="Effacer la recherche"
          >
            ✕
          </button>
        }
        @if (shortcut()) {
          <span class="px-1.5 py-0.5 rounded bg-riso-paper text-[10px] font-mono text-riso-muted border border-riso-ink/40 select-none">
            {{ shortcut() }}
          </span>
        }
      </div>
    </div>
  `
})
export class SearchInputComponent {
  readonly value = input<string>('');
  readonly placeholder = input<string>('Consulter les archives...');
  readonly shortcut = input<string>('⌘K');

  readonly valueChange = output<string>();
  readonly cleared = output<void>();
  readonly submitted = output<string>();
  readonly focused = output<void>();
  readonly blurred = output<void>();

  onInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.valueChange.emit(val);
  }
}
