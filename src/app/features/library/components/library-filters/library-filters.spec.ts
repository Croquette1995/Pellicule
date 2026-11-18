import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LibraryFiltersComponent } from './library-filters';

describe('LibraryFiltersComponent', () => {
  let component: LibraryFiltersComponent;
  let fixture: ComponentFixture<LibraryFiltersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LibraryFiltersComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LibraryFiltersComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('genres', []);
    fixture.componentRef.setInput('decadeButtons', [1990, 2000, 2010, 2020]);
    fixture.componentRef.setInput('minYear', 1990);
    fixture.componentRef.setInput('maxYear', 2025);
    fixture.componentRef.setInput('activeFiltersCount', 0);
    fixture.componentRef.setInput('filteredMoviesCount', 0);
    fixture.componentRef.setInput('selectedGenreIds', []);
    fixture.componentRef.setInput('selectedDecades', []);
    fixture.componentRef.setInput('searchTerm', '');
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
