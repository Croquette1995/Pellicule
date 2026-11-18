import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { RatingComponent } from './rating.component';

describe('RatingComponent', () => {
  let component: RatingComponent;
  let fixture: ComponentFixture<RatingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RatingComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RatingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should default to null ("Non noté") with zero active reels and no clear button', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(component.value()).toBeNull();
    expect(el.textContent).toContain('Non noté');
    expect(el.textContent).not.toContain('8.0 / 10');

    const activeReels = el.querySelectorAll('svg.text-riso-rust');
    expect(activeReels.length).toBe(0);

    const clearBtn = el.querySelector('button[title="Effacer la note"]');
    expect(clearBtn).toBeNull();
  });

  it('should render active reels, formatted score, verdict, and clear button when value is set', () => {
    fixture.componentRef.setInput('value', 8);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('8.0 / 10');
    expect(el.textContent).toContain('HAUTEMENT RECOMMANDÉ');

    const activeReels = el.querySelectorAll('svg.text-riso-rust');
    expect(activeReels.length).toBe(4);

    const clearBtn = el.querySelector('button[title="Effacer la note"]');
    expect(clearBtn).not.toBeNull();
  });

  it('should emit rating value when clicking a reel and null when clicking clear', () => {
    const emitSpy = vi.spyOn(component.ratingChange, 'emit');

    const reelButtons = fixture.nativeElement.querySelectorAll(
      'button[aria-label^="Noter "]'
    ) as NodeListOf<HTMLButtonElement>;
    expect(reelButtons.length).toBe(5);

    reelButtons[3].click();
    expect(emitSpy).toHaveBeenCalledWith(8);

    fixture.componentRef.setInput('value', 8);
    fixture.detectChanges();

    const clearBtn = fixture.nativeElement.querySelector(
      'button[title="Effacer la note"]'
    ) as HTMLButtonElement;
    clearBtn.click();
    expect(emitSpy).toHaveBeenCalledWith(null);
  });

  it('should not emit or show clear button when readonly is true', () => {
    fixture.componentRef.setInput('value', 6);
    fixture.componentRef.setInput('readonly', true);
    fixture.detectChanges();

    const emitSpy = vi.spyOn(component.ratingChange, 'emit');
    const reelButtons = fixture.nativeElement.querySelectorAll(
      'button[aria-label^="Noter "]'
    ) as NodeListOf<HTMLButtonElement>;
    reelButtons[4].click();

    expect(emitSpy).not.toHaveBeenCalled();
    expect(
      fixture.nativeElement.querySelector('button[title="Effacer la note"]')
    ).toBeNull();
  });
});
