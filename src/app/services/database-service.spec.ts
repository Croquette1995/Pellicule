import { TestBed } from '@angular/core/testing';
import { Transaction } from 'dexie';
import { vi } from 'vitest';
import { AppDb } from './database-service';

describe('AppDb', () => {
  let service: AppDb;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AppDb);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should configure version 29 with movieMetadata and watchLogs synced and no legacy userMetadata in cloud schema', () => {
    expect(service.verno).toBe(29);
    expect(service.movieMetadata).toBeTruthy();
    expect(service.watchLogs).toBeTruthy();
    expect(service.cloud.schema?.['movieMetadata']?.markedForSync).toBe(true);
    expect(service.cloud.schema?.['watchLogs']?.markedForSync).toBe(true);
    expect('userMetadata' in (service.cloud.schema ?? {})).toBe(false);
  });

  it('should migrate legacy userMetadata rows to movieMetadata when legacy store exists', async () => {
    const bulkPut = vi.fn().mockResolvedValue(undefined);
    const legacyRows = [
      {
        id: 'uuid-1',
        tmdbId: 550,
        isOwned: true,
        isWatched: true,
        personalRating: 5,
        addedAt: new Date('2026-03-01'),
      },
      {
        movieId: 'legacy-key-2',
        tmdbId: 680,
        isOwned: false,
        isWatched: false,
        personalRating: null,
        addedAt: new Date('2026-02-21'),
      },
    ];

    const fakeTx = {
      idbtrans: {
        objectStoreNames: {
          contains: (name: string) => name === 'userMetadata',
        },
      },
      table: (name: string) => {
        if (name === 'userMetadata') {
          return { toArray: vi.fn().mockResolvedValue(legacyRows) };
        }
        if (name === 'movieMetadata') {
          return { bulkPut };
        }
        throw new Error(`Unexpected table ${name}`);
      },
    } as unknown as Transaction;

    await service.migrateLegacyUserMetadata(fakeTx);

    expect(bulkPut).toHaveBeenCalledWith([
      expect.objectContaining({ id: 'uuid-1', tmdbId: 550 }),
      expect.objectContaining({ id: 'legacy-key-2', tmdbId: 680 }),
    ]);
  });

  it('should skip legacy userMetadata migration when store was already dropped in v27', async () => {
    const tableSpy = vi.fn();
    const fakeTx = {
      idbtrans: {
        objectStoreNames: {
          contains: () => false,
        },
      },
      table: tableSpy,
    } as unknown as Transaction;

    await service.migrateLegacyUserMetadata(fakeTx);
    expect(tableSpy).not.toHaveBeenCalled();
  });

  it('should purge userMetadata from persisted $syncState schema, syncState and $baseRevs', async () => {
    const putSpy = vi.fn().mockResolvedValue(undefined);
    const deleteBaseRevsSpy = vi.fn().mockResolvedValue(1);

    const persistedSchema = {
      movies: { markedForSync: true, primaryKey: 'id' },
      userMetadata: { markedForSync: true, primaryKey: 'id' },
      movieMetadata: { markedForSync: true, primaryKey: 'id' },
    };

    const persistedSyncState = {
      syncedTables: ['movies', 'userMetadata'],
      latestRevisions: { movies: 10, userMetadata: 4 },
      error: '422 Illegal to change primary key',
    };

    const fakeTx = {
      idbtrans: {
        objectStoreNames: {
          contains: (name: string) => name === '$syncState' || name === '$baseRevs',
        },
      },
      table: (name: string) => {
        if (name === '$syncState') {
          return {
            get: vi.fn().mockImplementation(async (key: string) => {
              if (key === 'schema') return persistedSchema;
              if (key === 'syncState') return persistedSyncState;
              return undefined;
            }),
            put: putSpy,
          };
        }
        if (name === '$baseRevs') {
          return {
            where: vi.fn().mockReturnValue({
              equals: vi.fn().mockReturnValue({
                delete: deleteBaseRevsSpy,
              }),
            }),
          };
        }
        throw new Error(`Unexpected table ${name}`);
      },
    } as unknown as Transaction;

    await service.cleanupLegacyUserMetadataSyncState(fakeTx);

    expect(putSpy).toHaveBeenCalledWith(
      {
        movies: { markedForSync: true, primaryKey: 'id' },
        movieMetadata: { markedForSync: true, primaryKey: 'id' },
      },
      'schema'
    );
    expect(putSpy).toHaveBeenCalledWith(
      {
        syncedTables: ['movies'],
        latestRevisions: { movies: 10 },
      },
      'syncState'
    );
    expect(deleteBaseRevsSpy).toHaveBeenCalled();
  });
});
