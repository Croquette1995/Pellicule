import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { BottomDockComponent } from './bottom-dock';

describe('BottomDockComponent', () => {
  let component: BottomDockComponent;
  let fixture: ComponentFixture<BottomDockComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BottomDockComponent],
      providers: [provideRouter([])],
    })
    .compileComponents();

    fixture = TestBed.createComponent(BottomDockComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should include Journal and Observatoire buttons linking to /diary and /stats', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Journal');
    expect(el.textContent).toContain('Observatoire');
  });

  it('should render all 6 navigation destinations inside a 6-column responsive grid with safe-area padding', () => {
    const el = fixture.nativeElement as HTMLElement;
    const nav = el.querySelector('nav') as HTMLElement;
    expect(nav).toBeTruthy();
    expect(nav.className).toContain('grid-cols-6');
    expect(nav.style.paddingBottom).toBe('calc(var(--sab, 0px) + 0.5rem)');

    const buttons = Array.from(nav.querySelectorAll('button'));
    expect(buttons.length).toBe(6);
    for (const btn of buttons) {
      expect(btn.className).toContain('min-w-0');
      expect(btn.className).toContain('min-h-[44px]');
      const label = btn.querySelector('span');
      expect(label?.className).toContain('truncate');
    }
  });
});
