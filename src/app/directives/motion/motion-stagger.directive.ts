import {
  Directive,
  ElementRef,
  input,
  effect,
  inject,
  afterNextRender,
} from '@angular/core';
import { animate, stagger } from 'motion';
import { MotionEasing, shouldReduceMotion } from './motion.config';

@Directive({
  selector: '[appMotionStagger]',
  standalone: true,
})
export class MotionStaggerDirective {
  private readonly el = inject(ElementRef);

  readonly selector = input<string>('> *');
  readonly trigger = input<any>(null);
  readonly interval = input<number>(0.035);
  readonly duration = input<number>(0.35);

  constructor() {
    afterNextRender(() => {
      this.playStagger();
    });

    // Rejoue la cascade lorsque le trigger (ex: page, signal de données) change
    effect(() => {
      this.trigger();
      if (typeof window !== 'undefined') {
        // Double rAF pour s'assurer que la projection Angular a monté les nœuds du DOM
        requestAnimationFrame(() => {
          requestAnimationFrame(() => this.playStagger());
        });
      }
    });
  }

  private playStagger(): void {
    if (typeof window === 'undefined') return;
    const container = this.el.nativeElement as HTMLElement;
    if (!container) return;

    const rawSelector = this.selector().trim();
    const effectiveSelector = rawSelector.startsWith('>') ? `:scope ${rawSelector}` : rawSelector;
    const items = container.querySelectorAll(effectiveSelector);
    if (!items || items.length === 0) return;

    if (shouldReduceMotion()) {
      items.forEach((item) => {
        const el = item as HTMLElement;
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }

    // Évite le flash des éléments pendant le délai de cascade
    items.forEach((item) => {
      const el = item as HTMLElement;
      el.style.opacity = '0';
    });

    animate(
      items,
      {
        opacity: [0, 1],
        y: [14, 0],
        scale: [0.98, 1],
      },
      {
        delay: stagger(this.interval()),
        duration: this.duration(),
        ease: MotionEasing.easeOutCubic,
      }
    );
  }
}
