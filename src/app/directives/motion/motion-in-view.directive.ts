import {
  Directive,
  ElementRef,
  input,
  inject,
  afterNextRender,
} from '@angular/core';
import { inView, animate } from 'motion';
import { MotionEasing, shouldReduceMotion } from './motion.config';

@Directive({
  selector: '[appMotionInView]',
  standalone: true,
})
export class MotionInViewDirective {
  private readonly el = inject(ElementRef);

  readonly amount = input<number>(0.15);
  readonly duration = input<number>(0.4);

  constructor() {
    afterNextRender(() => {
      this.setupObserver();
    });
  }

  private setupObserver(): void {
    if (typeof window === 'undefined') return;
    const element = this.el.nativeElement as HTMLElement;
    if (!element) return;

    if (shouldReduceMotion()) {
      element.style.opacity = '1';
      element.style.transform = 'none';
      return;
    }

    inView(
      element,
      () => {
        animate(
          element,
          { opacity: [0, 1], y: [16, 0] },
          { duration: this.duration(), ease: MotionEasing.easeOutCubic }
        );
      },
      { amount: this.amount() }
    );
  }
}
