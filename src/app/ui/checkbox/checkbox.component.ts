import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'ui-checkbox',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      role="checkbox"
      [attr.aria-checked]="checked()"
      tabindex="0"
      (click)="toggle()"
      (keydown.space)="$event.preventDefault(); toggle()"
      (keydown.enter)="$event.preventDefault(); toggle()"
      class="flex items-center gap-3 cursor-pointer group select-none outline-none"
    >
      <div
        class="w-5 h-5 line-art-border flex items-center justify-center transition-colors shrink-0"
        [class]="checked() ? 'bg-riso-rust' : 'bg-riso-paper group-hover:border-riso-rust'"
      >
        @if (checked()) {
          <svg class="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
            <path d="M5 12l5 5L20 7"/>
          </svg>
        }
      </div>
      <div>
        @if (label()) {
          <span class="text-xs font-serifhead font-bold text-riso-ink group-hover:text-riso-rust transition-colors block leading-tight">
            {{ label() }}
          </span>
        }
        @if (description()) {
          <p class="text-[10px] font-mono text-riso-muted leading-tight mt-0.5">
            {{ description() }}
          </p>
        }
      </div>
    </div>
  `
})
export class CheckboxComponent {
  readonly checked = input<boolean>(false);
  readonly label = input<string>();
  readonly description = input<string>();

  readonly checkedChange = output<boolean>();

  toggle(): void {
    this.checkedChange.emit(!this.checked());
  }
}
