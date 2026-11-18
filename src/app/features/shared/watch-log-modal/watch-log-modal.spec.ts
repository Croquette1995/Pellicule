import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { WatchLogEntity } from '@models/entities/watch-log.entity';
import { WatchLogModalComponent } from './watch-log-modal';

describe('WatchLogModalComponent', () => {
  let component: WatchLogModalComponent;
  let fixture: ComponentFixture<WatchLogModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WatchLogModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(WatchLogModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('movieTitle', 'Psychose');
    fixture.componentRef.setInput('open', true);
    await fixture.whenStable();
  });

  it('should create, initialize default values, and render context chip labels', () => {
    expect(component).toBeTruthy();
    expect(component.isEditMode()).toBe(false);
    expect(component.isValid()).toBe(true);
    expect(component.context()).toBe('home');

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('En salle');
    expect(text).toContain('À domicile');
    expect(text).toContain('Festival');
    expect(text).toContain('Autre');
  });

  it('should prefill fields when initialLog is provided', async () => {
    const log: WatchLogEntity = {
      id: 'log-1',
      tmdbId: 539,
      watchedAt: '2026-10-31',
      rating: 10,
      review: 'Tension magistrale.',
      favoriteQuote: 'A boy’s best friend is his mother.',
      context: 'cinema',
      isRewatch: true,
      createdAt: new Date(),
    };

    fixture.componentRef.setInput('open', false);
    await fixture.whenStable();
    fixture.componentRef.setInput('initialLog', log);
    fixture.componentRef.setInput('open', true);
    await fixture.whenStable();

    expect(component.isEditMode()).toBe(true);
    expect(component.watchedAt()).toBe('2026-10-31');
    expect(component.context()).toBe('cinema');
    expect(component.isRewatch()).toBe(true);
    expect(component.rating()).toBe(10);
    expect(component.review()).toBe('Tension magistrale.');
    expect(component.favoriteQuote()).toBe('A boy’s best friend is his mother.');
  });

  it('should emit submitted form values on valid submit', () => {
    const spy = vi.spyOn(component.submitted, 'emit');
    component.watchedAt.set('2026-11-18');
    component.context.set('festival');
    component.isRewatch.set(true);
    component.rating.set(8);
    component.review.set('  Magnifique copie 35mm.  ');
    component.favoriteQuote.set('  Une réplique  ');

    component.onSubmit(new Event('submit'));

    expect(spy).toHaveBeenCalledWith({
      watchedAt: '2026-11-18',
      context: 'festival',
      isRewatch: true,
      rating: 8,
      review: 'Magnifique copie 35mm.',
      favoriteQuote: 'Une réplique',
    });
  });

  it('should not emit when date is invalid', () => {
    const spy = vi.spyOn(component.submitted, 'emit');
    component.watchedAt.set('invalid');

    expect(component.isValid()).toBe(false);
    component.onSubmit(new Event('submit'));
    expect(spy).not.toHaveBeenCalled();
  });
});
