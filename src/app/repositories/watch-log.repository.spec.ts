import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AppDb } from '@services/database-service';
import { WatchLogEntity } from '@models/entities/watch-log.entity';
import { sortWatchLogsDesc, WatchLogRepository } from './watch-log.repository';

describe('WatchLogRepository', () => {
  let repo: WatchLogRepository;
  let storedLogs: WatchLogEntity[];
  let mockDb: {
    watchLogs: {
      toArray: ReturnType<typeof vi.fn>;
      where: ReturnType<typeof vi.fn>;
      get: ReturnType<typeof vi.fn>;
      add: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(() => {
    storedLogs = [];
    mockDb = {
      watchLogs: {
        toArray: vi.fn().mockImplementation(async () => storedLogs),
        where: vi.fn().mockReturnValue({
          equals: vi.fn().mockImplementation((tmdbId: number) => ({
            toArray: vi.fn().mockImplementation(async () =>
              storedLogs.filter((l) => l.tmdbId === tmdbId)
            ),
          })),
        }),
        get: vi.fn().mockImplementation(async (id: string) =>
          storedLogs.find((l) => l.id === id)
        ),
        add: vi.fn().mockImplementation(async (entity: WatchLogEntity) => {
          storedLogs.push(entity);
          return entity.id;
        }),
        update: vi.fn().mockResolvedValue(1),
        delete: vi.fn().mockResolvedValue(undefined),
      },
    };

    TestBed.configureTestingModule({
      providers: [WatchLogRepository, { provide: AppDb, useValue: mockDb }],
    });

    repo = TestBed.inject(WatchLogRepository);
  });

  it('should add a watch log with a uuidv4 primary key', async () => {
    const created = await repo.addLog({
      tmdbId: 550,
      watchedAt: '2026-11-18',
      rating: 9,
      review: 'Chef-d’œuvre.',
      favoriteQuote: 'Test quote',
      context: 'cinema',
      isRewatch: false,
    });

    expect(mockDb.watchLogs.add).toHaveBeenCalledTimes(1);
    expect(created.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
    expect(created.createdAt).toBeInstanceOf(Date);
  });

  it('should sort logs chronologically descending with createdAt tie-breaker', () => {
    const logs: WatchLogEntity[] = [
      {
        id: 'old',
        tmdbId: 550,
        watchedAt: '2026-01-10',
        rating: 8,
        review: 'Ancien',
        isRewatch: false,
        createdAt: new Date('2026-01-10T10:00:00Z'),
      },
      {
        id: 'same-day-early',
        tmdbId: 550,
        watchedAt: '2026-11-18',
        rating: 8,
        review: 'Matin',
        isRewatch: true,
        createdAt: new Date('2026-11-18T09:00:00Z'),
      },
      {
        id: 'same-day-late',
        tmdbId: 550,
        watchedAt: '2026-11-18',
        rating: 9,
        review: 'Soir',
        isRewatch: true,
        createdAt: new Date('2026-11-18T21:00:00Z'),
      },
    ];

    const sorted = sortWatchLogsDesc(logs);
    expect(sorted.map((l) => l.id)).toEqual(['same-day-late', 'same-day-early', 'old']);
  });

  it('should return logs for a specific tmdbId sorted chronologically', async () => {
    storedLogs = [
      {
        id: '1',
        tmdbId: 550,
        watchedAt: '2025-05-01',
        rating: 8,
        review: 'Premier',
        isRewatch: false,
        createdAt: new Date('2025-05-01T20:00:00Z'),
      },
      {
        id: '2',
        tmdbId: 238,
        watchedAt: '2026-01-01',
        rating: 10,
        review: 'Autre film',
        isRewatch: false,
        createdAt: new Date('2026-01-01T20:00:00Z'),
      },
      {
        id: '3',
        tmdbId: 550,
        watchedAt: '2026-11-18',
        rating: 9,
        review: 'Deuxième',
        isRewatch: true,
        createdAt: new Date('2026-11-18T20:00:00Z'),
      },
    ];

    const result = await repo.getLogsByTmdbId(550);
    expect(result.map((l) => l.id)).toEqual(['3', '1']);
  });

  it('should update and delete logs by string id', async () => {
    await repo.updateLog('log-1', { review: 'Édité' });
    expect(mockDb.watchLogs.update).toHaveBeenCalledWith('log-1', { review: 'Édité' });

    await repo.deleteLog('log-1');
    expect(mockDb.watchLogs.delete).toHaveBeenCalledWith('log-1');
  });
});
