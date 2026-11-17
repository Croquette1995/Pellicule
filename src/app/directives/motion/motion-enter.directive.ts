import {
  Directive,
  ElementRef,
  input,
  inject,
  afterNextRender,
} from '@angular/core';
import { animate } from 'motion';
import { MotionEasing, shouldReduceMotion } from './motion.config';

export type MotionEnterVariant = 'fade' | 'slide-up' | 'slide-down' | 'scale';

@Directive({
  selector: '[appMotionEnter]',
  standalone: true,
})
export class MotionEnterDirective {
  private readonly el = inject(ElementRef);

  readonly variant = input<MotionEnterVariant>('slide-up');
  readonly delay = input<number>(0);
  readonly duration = input<number>(0.35);

  constructor() {
    afterNextRender(() => {
      this.playEnter();
    });
  }

  private playEnter(): void {
    if (typeof window === 'undefined') return;
    const element = this.el.nativeElement as HTMLElement;
    if (!element) return;

    if (shouldReduceMotion()) {
      element.style.opacity = '1';
      element.style.transform = 'none';
      return;
    }

    let keyframes: Record<string, any>;
    switch (this.variant()) {
      case 'fade':
        keyframes = { opacity: [0, 1] };
        break;
      case 'slide-down':
        keyframes = { opacity: [0, 1], y: [-14, 0] };
        break;
      case 'scale':
        keyframes = { opacity: [0, 1], scale: [0.95, 1] };
        break;
      case 'slide-up':
      default:
        keyframes = { opacity: [0, 1], y: [14, 0] };
        break;
    }

    animate(element, keyframes, {
      delay: this.delay(),
      duration: this.duration(),
      ease: MotionEasing.easeOutCubic,
    });
  }
}
