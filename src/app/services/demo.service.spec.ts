import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { DEMO_MOVIES, DEMO_SCAN_FILENAMES, DEMO_TV_SHOWS, DEMO_UNRESOLVED_MOVIES } from '../data/demo-seed.data';
import { MovieRepository } from '../repositories/movie.repository';
import { TvRepository } from '../repositories/tv.repository';
import { TmdbApi } from '@services/api/tmdb-api.service';
import { TmdbConfigService } from '@services/api/tmdb-config.service';
import { AuthService } from '@services/authService';
import { MovieService } from '@services/movie';
import { ToastService } from '@services/toast.service';
import { DemoService } from './demo.service';

describe('DemoService', () => {
  let service: DemoService;
  let isDemoUserSig: ReturnType<typeof signal<boolean>>;
  let isScanningSig: ReturnType<typeof signal<boolean>>;
  let mockAuth: {
    isDemoUser: ReturnType<typeof signal<boolean>>;
    loginAsDemo: ReturnType<typeof vi.fn>;
    syncDemoState: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  let mockMovieRepo: {
    isDatabaseEmpty: ReturnType<typeof vi.fn>;
    wipeAll: ReturnType<typeof vi.fn>;
    upsertGenres: ReturnType<typeof vi.fn>;
    upsertMovie: ReturnType<typeof vi.fn>;
    upsertMetadata: ReturnType<typeof vi.fn>;
    addUnresolved: ReturnType<typeof vi.fn>;
  };
  let mockTvRepo: {
    upsertGenres: ReturnType<typeof vi.fn>;
    upsertTvShow: ReturnType<typeof vi.fn>;
    upsertTvMetadata: ReturnType<typeof vi.fn>;
  };
  let mockMovieService: {
    isScanning: ReturnType<typeof signal<boolean>>;
    syncLocalLibrary: ReturnType<typeof vi.fn>;
  };
  let mockToast: { show: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    isDemoUserSig = signal(false);
    isScanningSig = signal(false);

    mockAuth = {
      isDemoUser: isDemoUserSig,
      loginAsDemo: vi.fn().mockImplementation(async () => {
        isDemoUserSig.set(true);
        return true;
      }),
      syncDemoState: vi.fn().mockResolvedValue(undefined),
      logout: vi.fn().mockImplementation(async () => {
        isDemoUserSig.set(false);
      }),
    };

    mockMovieRepo = {
      isDatabaseEmpty: vi.fn().mockResolvedValue(true),
      wipeAll: vi.fn().mockResolvedValue(undefined),
      upsertGenres: vi.fn().mockResolvedValue(undefined),
      upsertMovie: vi.fn().mockResolvedValue(undefined),
      upsertMetadata: vi.fn().mockResolvedValue(undefined),
      addUnresolved: vi.fn().mockResolvedValue(undefined),
    };

    mockTvRepo = {
      upsertGenres: vi.fn().mockResolvedValue(undefined),
      upsertTvShow: vi.fn().mockResolvedValue(undefined),
      upsertTvMetadata: vi.fn().mockResolvedValue(undefined),
    };

    mockMovieService = {
      isScanning: isScanningSig,
      syncLocalLibrary: vi.fn().mockResolvedValue(undefined),
    };

    mockToast = { show: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        DemoService,
        { provide: AuthService, useValue: mockAuth },
        { provide: MovieRepository, useValue: mockMovieRepo },
        { provide: TvRepository, useValue: mockTvRepo },
        { provide: MovieService, useValue: mockMovieService },
        { provide: TmdbApi, useValue: {} },
        { provide: TmdbConfigService, useValue: { isConfigured: signal(false) } },
        { provide: ToastService, useValue: mockToast },
      ],
    });

    service = TestBed.inject(DemoService);
  });

  it('should activate demo and seed database when demo account is empty', async () => {
    await service.activateDemo();

    expect(mockAuth.loginAsDemo).toHaveBeenCalledTimes(1);
    expect(mockMovieRepo.isDatabaseEmpty).toHaveBeenCalledTimes(1);
    expect(mockMovieRepo.upsertGenres).toHaveBeenCalled();
    expect(mockMovieRepo.upsertMovie).toHaveBeenCalledTimes(DEMO_MOVIES.length);
    expect(mockMovieRepo.upsertMetadata).toHaveBeenCalledTimes(DEMO_MOVIES.length);
    expect(mockTvRepo.upsertTvShow).toHaveBeenCalledTimes(DEMO_TV_SHOWS.length);
    expect(mockTvRepo.upsertTvMetadata).toHaveBeenCalledTimes(DEMO_TV_SHOWS.length);
    expect(mockMovieRepo.addUnresolved).toHaveBeenCalledTimes(DEMO_UNRESOLVED_MOVIES.length);
    expect(mockAuth.syncDemoState).toHaveBeenCalledWith('push');
    expect(service.isDemoActive()).toBe(true);
    expect(mockToast.show).toHaveBeenCalledWith(
      'Édition Démo activée',
      expect.any(String),
      'ÉDITION DÉMO',
      'success'
    );
  });

  it('should skip seeding when demo account already contains synced data', async () => {
    mockMovieRepo.isDatabaseEmpty.mockResolvedValueOnce(false);

    await service.activateDemo();

    expect(mockAuth.loginAsDemo).toHaveBeenCalledTimes(1);
    expect(mockMovieRepo.upsertMovie).not.toHaveBeenCalled();
    expect(mockAuth.syncDemoState).not.toHaveBeenCalled();
  });

  it('should abort activation if loginAsDemo returns false', async () => {
    mockAuth.loginAsDemo.mockResolvedValueOnce(false);

    await service.activateDemo();

    expect(mockMovieRepo.isDatabaseEmpty).not.toHaveBeenCalled();
    expect(mockMovieRepo.upsertMovie).not.toHaveBeenCalled();
  });

  it('should wipe and re-seed demo data on resetDemo', async () => {
    isDemoUserSig.set(true);

    await service.resetDemo();

    expect(mockMovieRepo.wipeAll).toHaveBeenCalledTimes(1);
    expect(mockMovieRepo.upsertMovie).toHaveBeenCalledTimes(DEMO_MOVIES.length);
    expect(mockTvRepo.upsertTvShow).toHaveBeenCalledTimes(DEMO_TV_SHOWS.length);
    expect(mockMovieRepo.addUnresolved).toHaveBeenCalledTimes(DEMO_UNRESOLVED_MOVIES.length);
    expect(mockAuth.syncDemoState).toHaveBeenCalledWith('push');
    expect(mockToast.show).toHaveBeenCalledWith(
      'Archive démo réinitialisée',
      expect.any(String),
      'ÉDITION DÉMO',
      'success'
    );
  });

  it('should call force logout when exiting active demo', async () => {
    isDemoUserSig.set(true);

    await service.exitDemo();

    expect(mockAuth.logout).toHaveBeenCalledWith({ force: true });
    expect(service.isDemoActive()).toBe(false);
  });

  it('should trigger MovieService.syncLocalLibrary with demo filenames on simulateLocalScan', async () => {
    isDemoUserSig.set(true);

    await service.simulateLocalScan();

    expect(mockMovieService.syncLocalLibrary).toHaveBeenCalledWith(DEMO_SCAN_FILENAMES);
    expect(mockAuth.syncDemoState).toHaveBeenCalledWith('push');
    expect(mockToast.show).toHaveBeenCalledWith(
      'Scan simulé terminé',
      expect.stringContaining(`${DEMO_SCAN_FILENAMES.length} fichiers`),
      'INDEXATION DÉMO',
      'info'
    );
  });
});
