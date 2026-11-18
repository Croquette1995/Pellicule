import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BadgeComponent, BadgeVariant } from './badge.component';

@Component({
  standalone: true,
  imports: [BadgeComponent],
  template: `<ui-badge [variant]="variant()" topText="SÉANCES">42</ui-badge>`,
})
class TestBadgeHostComponent {
  variant = signal<BadgeVariant>('cartouche');
}

describe('BadgeComponent', () => {
  let fixture: ComponentFixture<TestBadgeHostComponent>;
  let host: TestBadgeHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestBadgeHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestBadgeHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should project content across all variants (stamp, cartouche, status, tag)', () => {
    const variants: BadgeVariant[] = ['stamp', 'cartouche', 'status', 'tag'];
    for (const variant of variants) {
      host.variant.set(variant);
      fixture.detectChanges();
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('42');
    }
  });
});
