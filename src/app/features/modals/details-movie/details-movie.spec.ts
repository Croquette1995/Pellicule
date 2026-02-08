import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DetailsMovie } from './details-movie';

describe('DetailsMovie', () => {
  let component: DetailsMovie;
  let fixture: ComponentFixture<DetailsMovie>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetailsMovie]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DetailsMovie);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
