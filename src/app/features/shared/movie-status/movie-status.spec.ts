import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { MovieStatus } from './movie-status';
import { MovieService } from '@services/movie';

describe('MovieStatus', () => {
  let component: MovieStatus;
  let fixture: ComponentFixture<MovieStatus>;

  beforeEach(async () => {
    const mockMovieService = {
      toggleOwned: vi.fn().mockResolvedValue(undefined),
      toggleWatched: vi.fn().mockResolvedValue(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [MovieStatus],
      providers: [{ provide: MovieService, useValue: mockMovieService }],
    }).compileComponents();

    fixture = TestBed.createComponent(MovieStatus);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('meta', null);
    fixture.componentRef.setInput('tmdbId', 123);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
