import { TestBed } from '@angular/core/testing';
import { APP_ENVIRONMENT, TmdbConfigService, TmdbNotConfiguredError } from './tmdb-config.service';

describe('TmdbConfigService', () => {
  it('should default to proxy mode using environment.tmdbProxyUrl without Authorization header', () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: APP_ENVIRONMENT,
          useValue: {
            production: true,
            tmdbProxyUrl: 'https://pellicule.corentin-chiodo.workers.dev/',
            tmdbApiToken: 'should-be-ignored-when-proxy-is-set',
          },
        },
      ],
    });

    const service = TestBed.inject(TmdbConfigService);
    expect(service.mode()).toBe('proxy');
    expect(service.isConfigured()).toBe(true);
    expect(service.usesProxy()).toBe(true);
    expect(service.baseUrl()).toBe('https://pellicule.corentin-chiodo.workers.dev/3');
    expect(service.getHeaders()).toEqual({ accept: 'application/json' });
  });

  it('should not append /3 twice when tmdbProxyUrl already ends with /3', () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: APP_ENVIRONMENT,
          useValue: {
            production: false,
            tmdbProxyUrl: 'https://pellicule.corentin-chiodo.workers.dev/3/',
            tmdbApiToken: '',
          },
        },
      ],
    });

    const service = TestBed.inject(TmdbConfigService);
    expect(service.baseUrl()).toBe('https://pellicule.corentin-chiodo.workers.dev/3');
  });

  it('should fall back to token mode when tmdbProxyUrl is empty and tmdbApiToken is provided', () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: APP_ENVIRONMENT,
          useValue: {
            production: false,
            tmdbProxyUrl: '   ',
            tmdbApiToken: 'Bearer fake-local-token ',
          },
        },
      ],
    });

    const service = TestBed.inject(TmdbConfigService);
    expect(service.mode()).toBe('token');
    expect(service.isConfigured()).toBe(true);
    expect(service.usesProxy()).toBe(false);
    expect(service.baseUrl()).toBe('https://api.themoviedb.org/3');
    expect(service.getHeaders()).toEqual({
      Authorization: 'Bearer fake-local-token',
      accept: 'application/json',
    });
  });

  it('should report unconfigured and throw TmdbNotConfiguredError when neither proxy nor token is set', () => {
    TestBed.configureTestingModule({
      providers: [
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

    const service = TestBed.inject(TmdbConfigService);
    expect(service.mode()).toBe('unconfigured');
    expect(service.isConfigured()).toBe(false);
    expect(() => service.getHeaders()).toThrow(TmdbNotConfiguredError);
  });
});
