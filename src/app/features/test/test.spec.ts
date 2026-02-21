import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestComponent } from './test';
import { MovieService } from '../../services/movie';
import { FileSystemService } from '../../services/file-system';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';

describe('TestComponent', () => {
  let component: TestComponent;
  let fixture: ComponentFixture<TestComponent>;
  let movieService: jasmine.SpyObj<MovieService>;
  let fileSystemService: jasmine.SpyObj<FileSystemService>;
  let dialog: jasmine.SpyObj<MatDialog>;

  beforeEach(async () => {
    const movieServiceSpy = jasmine.createSpyObj('MovieService', ['searchMovie', 'getPosterUrl', 'moviesResource']);
    const fileSystemServiceSpy = jasmine.createSpyObj('FileSystemService', ['openFilePicker', 'openDirectoryPicker', 'saveFile']);
    const dialogSpy = jasmine.createSpyObj('MatDialog', ['open']);

    await TestBed.configureTestingModule({
      imports: [TestComponent],
      providers: [
        { provide: MovieService, useValue: movieServiceSpy },
        { provide: FileSystemService, useValue: fileSystemServiceSpy },
        { provide: MatDialog, useValue: dialogSpy }
      ]
    }).compileComponents();

    movieService = TestBed.inject(MovieService) as jasmine.SpyObj<MovieService>;
    fileSystemService = TestBed.inject(FileSystemService) as jasmine.SpyObj<FileSystemService>;
    dialog = TestBed.inject(MatDialog) as jasmine.SpyObj<MatDialog>;

    fixture = TestBed.createComponent(TestComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should clear the movie title input', () => {
    component.movieTitle.set('Inception');
    component.clearInputMovieTitle();
    expect(component.movieTitle()).toBe('');
  });

  it('should get the poster URL', () => {
    const posterPath = '/path/to/poster.jpg';
    const expectedUrl = 'https://image.tmdb.org/t/p/w92/path/to/poster.jpg';
    movieService.getPosterUrl.and.returnValue(expectedUrl);
    const result = component.getPosterUrl(posterPath);
    expect(result).toBe(expectedUrl);
    expect(movieService.getPosterUrl).toHaveBeenCalledWith(posterPath, 'w92');
  });

  it('should open the movie details dialog', () => {
    const movieId = 123;
    component.getMovieDetails(movieId);
    expect(dialog.open).toHaveBeenCalled();
  });

  it('should load the library', async () => {
    const fileList = ['film1.mkv', 'film2.mkv'];
    fileSystemService.openFilePicker.and.returnValue(Promise.resolve(fileList));
    await component.loadLibrary();
    expect(fileSystemService.openFilePicker).toHaveBeenCalled();
    expect(movieService.syncLocalLibrary).toHaveBeenCalledWith(fileList.sort());
  });

  it('should fetch the library', async () => {
    await component.fetchLibrary();
    expect(movieService.fetchAndUpdateLibrary).toHaveBeenCalled();
  });
});
