import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'ui-switch',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center justify-between gap-4 select-none">
      @if (label()) {
        <div class="text-xs font-mono text-riso-ink">
          <span>{{ label() }}</span>
          @if (stateText()) {
            <strong class="text-riso-rust ml-1 font-bold">{{ stateText() }}</strong>
          }
        </div>
      }

      <div
        role="switch"
        [attr.aria-checked]="checked()"
        tabindex="0"
        (click)="toggle()"
        (keydown.space)="$event.preventDefault(); toggle()"
        (keydown.enter)="$event.preventDefault(); toggle()"
        class="w-11 h-6 line-art-border rounded-full p-0.5 transition-colors cursor-pointer relative shrink-0 outline-none"
        [class]="checked() ? 'bg-riso-rust' : 'bg-riso-sand'"
      >
        <div
          class="w-4 h-4 rounded-full bg-riso-paper border border-riso-ink transition-transform shadow-xs"
          [class.translate-x-5]="checked()"
          [class.translate-x-0]="!checked()"
        ></div>
      </div>
    </div>
  `
})
export class SwitchComponent {
  readonly checked = input<boolean>(false);
  readonly label = input<string>();
  readonly activeText = input<string>('ACTIF');
  readonly inactiveText = input<string>('SUSPENDU');

  readonly checkedChange = output<boolean>();

  protected stateText(): string {
    return this.checked() ? this.activeText() : this.inactiveText();
  }

  toggle(): void {
    this.checkedChange.emit(!this.checked());
  }
}
