import { computed, Directive, input } from '@angular/core';

export interface SafeAreaEdges {
  top?: boolean;
  bottom?: boolean;
  left?: boolean;
  right?: boolean;
}

export interface SafeAreaSpacing {
  top?: string;
  bottom?: string;
  left?: string;
  right?: string;
}

type SafeAreaEdge = keyof SafeAreaEdges;

const SAFE_AREA_VAR: Record<SafeAreaEdge, string> = {
  top: 'var(--sat, 0px)',
  bottom: 'var(--sab, 0px)',
  left: 'var(--sal, 0px)',
  right: 'var(--sar, 0px)',
};

/**
 * Primitive réutilisable inspirée de `SafeArea` (Flutter).
 * Applique uniquement les paddings des bords activés afin de ne pas écraser
 * les classes utilitaires Tailwind des autres côtés.
 */
@Directive({
  selector: '[appSafeArea]',
  standalone: true,
  host: {
    '[style.padding-top]': 'paddingTop()',
    '[style.padding-bottom]': 'paddingBottom()',
    '[style.padding-left]': 'paddingLeft()',
    '[style.padding-right]': 'paddingRight()',
  },
})
export class SafeAreaDirective {
  readonly appSafeArea = input<SafeAreaEdges | boolean | ''>(true);
  readonly safeAreaMin = input<SafeAreaSpacing>({});
  readonly safeAreaExtra = input<SafeAreaSpacing>({});

  private readonly resolvedEdges = computed<Required<SafeAreaEdges>>(() => {
    const config = this.appSafeArea();
    if (config === true || config === '') {
      return { top: true, bottom: true, left: true, right: true };
    }
    if (config === false) {
      return { top: false, bottom: false, left: false, right: false };
    }
    return {
      top: config.top ?? false,
      bottom: config.bottom ?? false,
      left: config.left ?? false,
      right: config.right ?? false,
    };
  });

  protected readonly paddingTop = computed(() => this.resolveEdgePadding('top'));
  protected readonly paddingBottom = computed(() => this.resolveEdgePadding('bottom'));
  protected readonly paddingLeft = computed(() => this.resolveEdgePadding('left'));
  protected readonly paddingRight = computed(() => this.resolveEdgePadding('right'));

  private resolveEdgePadding(edge: SafeAreaEdge): string | null {
    if (!this.resolvedEdges()[edge]) {
      return null;
    }

    const inset = SAFE_AREA_VAR[edge];
    const extra = this.safeAreaExtra()[edge];
    if (extra) {
      return `calc(${inset} + ${extra})`;
    }

    const min = this.safeAreaMin()[edge];
    if (min) {
      return `max(${inset}, ${min})`;
    }

    return inset;
  }
}
