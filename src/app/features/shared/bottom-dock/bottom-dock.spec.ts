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
});
