/**
 * Configurations et utilitaires pour les animations Motion dans Angular 22
 * Cible 60/120 FPS sur GPU via Web Animations API (WAAPI)
 */

export const MotionEasing = {
  easeOutCubic: [0.215, 0.61, 0.355, 1] as [number, number, number, number],
  easeOutQuad: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number],
  easeInOutCubic: [0.645, 0.045, 0.355, 1] as [number, number, number, number],
};

export const MotionPresets = {
  springSnappy: {
    type: 'spring',
    stiffness: 450,
    damping: 22,
  } as const,
  springSoft: {
    type: 'spring',
    stiffness: 260,
    damping: 20,
  } as const,
  springBouncy: {
    type: 'spring',
    stiffness: 350,
    damping: 15,
  } as const,
  springDrawer: {
    type: 'spring',
    stiffness: 300,
    damping: 26,
    mass: 0.9,
  } as const,
  springIcon: {
    type: 'spring',
    stiffness: 500,
    damping: 18,
  } as const,
  springSmooth: {
    type: 'spring',
    stiffness: 220,
    damping: 24,
  } as const,
};

/**
 * Détecte si l'utilisateur ou l'OS a activé la réduction des mouvements
 */
export function shouldReduceMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
