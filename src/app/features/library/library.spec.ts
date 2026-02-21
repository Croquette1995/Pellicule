import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Library } from './library';
import { AppDb } from '../../services/database-service';
import { MovieService } from '../../services/movie';
import { Router } from '@angular/router';
import { of } from 'rxjs';

describe('Library', () => {
  let component: Library;
  let fixture: ComponentFixture<Library>;
  let mockAppDb: jasmine.SpyObj<AppDb>;
  let mockMovieService: jasmine.SpyObj<MovieService>;
  let mockRouter: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    mockAppDb = jasmine.createSpyObj('AppDb', ['movies', 'genres', 'userMetadata']);
    mockMovieService = jasmine.createSpyObj('MovieService', ['getPosterUrl']);
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [Library],
      providers: [
        { provide: AppDb, useValue: mockAppDb },
        { provide: MovieService, useValue: mockMovieService },
        { provide: Router, useValue: mockRouter }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Library);
    component = fixture.componentInstance;

    // Mock data
    mockAppDb.movies.toArray.and.returnValue(Promise.resolve([
      { id: 1, title: 'Film 1', release_date: '2020-01-01', poster_path: '/path1', genreIds: [1, 2], votes: 7.5 },
      { id: 2, title: 'Film 2', release_date: '2021-01-01', poster_path: '/path2', genreIds: [2, 3], votes: 8.0 }
    ]));

    mockAppDb.genres.toArray.and.returnValue(Promise.resolve([
      { id: 1, name: 'Action' },
      { id: 2, name: 'Comedy' },
      { id: 3, name: 'Drama' }
    ]));

    mockMovieService.getPosterUrl.and.callFake((path, size) => `https://image.tmdb.org/t/p/${size}${path}`);

    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize movies and genres', async () => {
    await component.ngOnInit();
    expect(component.movies().length).toBe(2);
    expect(component.allGenres().length).toBe(3);
  });

  it('should reset filters', () => {
    component.searchTerm.set('test');
    component.selectedGenreIds.set([1, 2]);
    component.startYear.set(2000);
    component.endYear.set(2020);
    component.selectedDecades.set([2010]);

    component.resetFilters();

    expect(component.searchTerm()).toBe('');
    expect(component.selectedGenreIds().length).toBe(0);
    expect(component.startYear()).toBeNull();
    expect(component.endYear()).toBeNull();
    expect(component.selectedDecades().length).toBe(0);
  });

  it('should update search term', () => {
    const event = { target: { value: 'new search' } } as unknown as Event;
    component.updateSearch(event);
    expect(component.searchTerm()).toBe('new search');
    expect(component.currentPage()).toBe(0);
  });

  it('should select and deselect decade', () => {
    component.selectDecade(2010);
    expect(component.selectedDecades()).toContain(2010);
    expect(component.startYear()).toBeNull();
    expect(component.endYear()).toBeNull();
    expect(component.currentPage()).toBe(0);

    component.selectDecade(2010);
    expect(component.selectedDecades()).not.toContain(2010);
  });

  it('should navigate to movie details', () => {
    component.showMovieDetails(1);
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/films/details', 1]);
  });
});
