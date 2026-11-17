import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MovieStatus } from './movie-status';

describe('MovieStatus', () => {
  let component: MovieStatus;
  let fixture: ComponentFixture<MovieStatus>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MovieStatus]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MovieStatus);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
