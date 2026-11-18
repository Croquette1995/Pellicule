import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SafeAreaDirective, SafeAreaEdges, SafeAreaSpacing } from './safe-area.directive';

@Component({
  standalone: true,
  imports: [SafeAreaDirective],
  template: `
    <div
      data-testid="target"
      [appSafeArea]="edges()"
      [safeAreaMin]="min()"
      [safeAreaExtra]="extra()"
    ></div>
  `,
})
class TestHostComponent {
  readonly edges = signal<SafeAreaEdges | boolean | ''>(true);
  readonly min = signal<SafeAreaSpacing>({});
  readonly extra = signal<SafeAreaSpacing>({});
}

describe('SafeAreaDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;
  let target: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
    target = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="target"]')!;
  });

  it('should apply all four safe-area insets when enabled with boolean true', () => {
    expect(target.style.paddingTop).toBe('var(--sat, 0px)');
    expect(target.style.paddingBottom).toBe('var(--sab, 0px)');
    expect(target.style.paddingLeft).toBe('var(--sal, 0px)');
    expect(target.style.paddingRight).toBe('var(--sar, 0px)');
  });

  it('should clear all inline paddings when disabled with false', () => {
    host.edges.set(false);
    fixture.detectChanges();

    expect(target.style.paddingTop).toBe('');
    expect(target.style.paddingBottom).toBe('');
    expect(target.style.paddingLeft).toBe('');
    expect(target.style.paddingRight).toBe('');
  });

  it('should apply only requested edges without touching disabled edges', () => {
    host.edges.set({ top: true, left: true });
    fixture.detectChanges();

    expect(target.style.paddingTop).toBe('var(--sat, 0px)');
    expect(target.style.paddingLeft).toBe('var(--sal, 0px)');
    expect(target.style.paddingBottom).toBe('');
    expect(target.style.paddingRight).toBe('');
  });

  it('should compose max() when safeAreaMin is provided', () => {
    host.edges.set({ top: true, right: true });
    host.min.set({ top: '0.625rem', right: '1rem' });
    fixture.detectChanges();

    expect(target.style.paddingTop).toBe('max(var(--sat, 0px), 0.625rem)');
    expect(target.style.paddingRight).toBe('max(var(--sar, 0px), 1rem)');
  });

  it('should compose calc() when safeAreaExtra is provided', () => {
    host.edges.set({ bottom: true });
    host.extra.set({ bottom: '5.25rem' });
    fixture.detectChanges();

    expect(target.style.paddingBottom).toBe('calc(var(--sab, 0px) + 5.25rem)');
  });
});
