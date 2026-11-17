import { MotionStaggerDirective } from './motion-stagger.directive';
import { MotionEnterDirective } from './motion-enter.directive';
import { MotionPressDirective } from './motion-press.directive';
import { MotionInViewDirective } from './motion-in-view.directive';

export * from './motion.config';
export * from './motion-stagger.directive';
export * from './motion-enter.directive';
export * from './motion-press.directive';
export * from './motion-in-view.directive';

export const MOTION_DIRECTIVES = [
  MotionStaggerDirective,
  MotionEnterDirective,
  MotionPressDirective,
  MotionInViewDirective,
] as const;
