import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { TmdbApi } from './tmdb-api.service';
import { APP_ENVIRONMENT, TmdbNotConfiguredError } from './tmdb-config.service';

describe('TmdbApi', () => {
  let httpMock: HttpTestingController;

  afterEach(() => {
    httpMock?.verify();
  });

  it('should call proxy URL without Authorization header when tmdbProxyUrl is configured', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: APP_ENVIRONMENT,
          useValue: {
            production: true,
            tmdbProxyUrl: 'https://pellicule.corentin-chiodo.workers.dev',
            tmdbApiToken: '',
          },
        },
      ],
    });

    const api = TestBed.inject(TmdbApi);
    httpMock = TestBed.inject(HttpTestingController);

    const promise = firstValueFrom(api.getMovieDetails(550));

    const req = httpMock.expectOne(
      'https://pellicule.corentin-chiodo.workers.dev/3/movie/550?language=fr'
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(req.request.headers.get('accept')).toBe('application/json');

    req.flush({ id: 550, title: 'Fight Club' });
    const result = await promise;
    expect(result).toEqual(expect.objectContaining({ id: 550, title: 'Fight Club' }));
  });

  it('should send Authorization header directly to TMDB when only tmdbApiToken is set', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: APP_ENVIRONMENT,
          useValue: {
            production: false,
            tmdbProxyUrl: '',
            tmdbApiToken: 'local-test-token',
          },
        },
      ],
    });

    const api = TestBed.inject(TmdbApi);
    httpMock = TestBed.inject(HttpTestingController);

    const promise = firstValueFrom(api.searchMovies('Inception'));

    const req = httpMock.expectOne(
      'https://api.themoviedb.org/3/search/movie?query=Inception&language=fr'
    );
    expect(req.request.headers.get('Authorization')).toBe('Bearer local-test-token');
    req.flush({ page: 1, results: [], total_pages: 1, total_results: 0 });
    await promise;
  });

  it('should emit TmdbNotConfiguredError without making HTTP call when unconfigured', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: APP_ENVIRONMENT,
          useValue: {
            production: false,
            tmdbProxyUrl: '',
            tmdbApiToken: '',
          },
        },
      ],
    });

    const api = TestBed.inject(TmdbApi);
    httpMock = TestBed.inject(HttpTestingController);

    await expect(firstValueFrom(api.getGenres())).rejects.toThrow(TmdbNotConfiguredError);
  });
});
