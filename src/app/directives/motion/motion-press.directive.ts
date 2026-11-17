import {
  Directive,
  ElementRef,
  input,
  inject,
  HostListener,
} from '@angular/core';
import { animate } from 'motion';
import { MotionPresets, shouldReduceMotion } from './motion.config';

@Directive({
  selector: '[appMotionPress]',
  standalone: true,
})
export class MotionPressDirective {
  private readonly el = inject(ElementRef);

  readonly scale = input<number>(0.96);
  readonly disabled = input<boolean>(false);

  private isPressed = false;

  @HostListener('pointerdown')
  onPointerDown(): void {
    if (this.disabled() || shouldReduceMotion()) return;
    this.isPressed = true;
    animate(
      this.el.nativeElement,
      { scale: this.scale() },
      { duration: 0.1, ease: 'easeOut' }
    );
  }

  @HostListener('pointerup')
  @HostListener('pointercancel')
  @HostListener('pointerleave')
  onPointerUp(): void {
    if (!this.isPressed || this.disabled() || shouldReduceMotion()) return;
    this.isPressed = false;
    animate(
      this.el.nativeElement,
      { scale: 1 },
      MotionPresets.springSnappy
    );
  }
}
