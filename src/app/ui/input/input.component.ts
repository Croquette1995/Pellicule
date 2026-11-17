import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'ui-input',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-1 w-full">
      @if (label()) {
        <label class="text-[10px] font-mono text-riso-muted uppercase tracking-wider">
          {{ label() }}
        </label>
      }

      <div class="flex relative">
        @if (prefix()) {
          <span class="inline-flex items-center px-3 text-[10px] font-mono bg-riso-sand border-y border-l border-riso-ink text-riso-muted whitespace-nowrap select-none">
            {{ prefix() }}
          </span>
        }
        <input
          [type]="type()"
          [value]="value()"
          [placeholder]="placeholder()"
          (input)="onInput($event)"
          class="w-full bg-riso-paper border border-riso-ink px-3 py-1.5 text-xs font-mono text-riso-ink placeholder:text-riso-muted focus:outline-none focus:ring-1 focus:ring-riso-rust transition shadow-xs"
          [class.border-l-0]="prefix()"
        />
      </div>

      @if (hint()) {
        <span class="text-[10px] font-mono text-riso-muted">{{ hint() }}</span>
      }
    </div>
  `
})
export class InputComponent {
  readonly label = input<string>();
  readonly prefix = input<string>();
  readonly type = input<string>('text');
  readonly value = input<string>('');
  readonly placeholder = input<string>('');
  readonly hint = input<string>();

  readonly valueChange = output<string>();

  onInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.valueChange.emit(val);
  }
}
