import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChipComponent, ChipVariant } from './chip.component';

@Component({
  standalone: true,
  imports: [ChipComponent],
  template: `<ui-chip [variant]="variant()">En salle</ui-chip>`,
})
class TestChipHostComponent {
  variant = signal<ChipVariant>('filter');
}

describe('ChipComponent', () => {
  let fixture: ComponentFixture<TestChipHostComponent>;
  let host: TestChipHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestChipHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestChipHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should project content across all variants (film, genre, filter, removable)', () => {
    const variants: ChipVariant[] = ['film', 'genre', 'filter', 'removable'];
    for (const variant of variants) {
      host.variant.set(variant);
      fixture.detectChanges();
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('En salle');
    }
  });
});
