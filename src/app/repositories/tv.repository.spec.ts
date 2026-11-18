import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TvRepository } from './tv.repository';
import { AppDb } from '@services/database-service';
import { TvShowEntity } from '@models/entities/tv-show.entity';
import { TvMetadata } from '@models/entities/tv-metadata';

describe('TvRepository', () => {
  let repo: TvRepository;
  let mockDb: {
    tvShows: {
      toArray: ReturnType<typeof vi.fn>;
      where: ReturnType<typeof vi.fn>;
      add: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    tvMetadata: {
      toArray: ReturnType<typeof vi.fn>;
      where: ReturnType<typeof vi.fn>;
      add: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      filter: ReturnType<typeof vi.fn>;
    };
    genres: {
      bulkPut: ReturnType<typeof vi.fn>;
    };
  };

  let existingShow: TvShowEntity | undefined;
  let existingMeta: TvMetadata | undefined;

  beforeEach(() => {
    existingShow = undefined;
    existingMeta = undefined;

    mockDb = {
      tvShows: {
        toArray: vi.fn().mockResolvedValue([]),
        where: vi.fn().mockReturnValue({
          equals: vi.fn().mockReturnValue({
            first: vi.fn().mockImplementation(async () => existingShow),
          }),
        }),
        add: vi.fn().mockResolvedValue('uuid'),
        update: vi.fn().mockResolvedValue(1),
      },
      tvMetadata: {
        toArray: vi.fn().mockResolvedValue([]),
        where: vi.fn().mockReturnValue({
          equals: vi.fn().mockReturnValue({
            first: vi.fn().mockImplementation(async () => existingMeta),
          }),
        }),
        add: vi.fn().mockResolvedValue('uuid'),
        update: vi.fn().mockResolvedValue(1),
        filter: vi.fn().mockReturnValue({
          toArray: vi.fn().mockResolvedValue([]),
        }),
      },
      genres: {
        bulkPut: vi.fn().mockResolvedValue(undefined),
      },
    };

    TestBed.configureTestingModule({
      providers: [TvRepository, { provide: AppDb, useValue: mockDb }],
    });

    repo = TestBed.inject(TvRepository);
  });

  it('should be created', () => {
    expect(repo).toBeTruthy();
  });

  it('should add a new tvShow with a uuidv4 id when not present', async () => {
    const data: Omit<TvShowEntity, 'id'> = {
      tmdbId: 1396,
      name: 'Breaking Bad',
      poster_path: '/poster.jpg',
      first_air_date: '2008-01-20',
      overview: 'A chemistry teacher...',
      votes: 8.9,
      genreIds: [18, 80],
      numberOfSeasons: 5,
      numberOfEpisodes: 62,
    };

    await repo.upsertTvShow(data);

    expect(mockDb.tvShows.add).toHaveBeenCalledTimes(1);
    const added = mockDb.tvShows.add.mock.calls[0][0] as TvShowEntity;
    expect(added.tmdbId).toBe(1396);
    expect(added.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
  });

  it('should update an existing tvShow instead of duplicating', async () => {
    existingShow = {
      id: 'existing-tv-uuid',
      tmdbId: 1396,
      name: 'Breaking Bad',
      poster_path: '/old.jpg',
      first_air_date: '2008-01-20',
      overview: 'Old',
      votes: 8.5,
      genreIds: [18],
    };

    await repo.upsertTvShow({
      tmdbId: 1396,
      name: 'Breaking Bad',
      poster_path: '/new.jpg',
      first_air_date: '2008-01-20',
      overview: 'Updated',
      votes: 8.9,
      genreIds: [18, 80],
    });

    expect(mockDb.tvShows.add).not.toHaveBeenCalled();
    expect(mockDb.tvShows.update).toHaveBeenCalledWith(
      'existing-tv-uuid',
      expect.objectContaining({ overview: 'Updated' })
    );
  });

  it('should add tvMetadata with a uuidv4 id and update existing metadata', async () => {
    const metaPayload: Omit<TvMetadata, 'id'> = {
      tmdbId: 1396,
      isOwned: true,
      status: 'watching',
      watchedEpisodes: ['S1E1'],
      personalRating: 9,
      addedAt: new Date(),
    };

    await repo.upsertTvMetadata(metaPayload);
    expect(mockDb.tvMetadata.add).toHaveBeenCalledTimes(1);
    const added = mockDb.tvMetadata.add.mock.calls[0][0] as TvMetadata;
    expect(added.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );

    existingMeta = { ...metaPayload, id: 'existing-meta-uuid' };
    await repo.updateTvMetadata(1396, { status: 'completed' });
    expect(mockDb.tvMetadata.update).toHaveBeenCalledWith('existing-meta-uuid', {
      status: 'completed',
    });
  });

  it('should upsert genres with deterministic string ids', async () => {
    await repo.upsertGenres([{ id: 10765, name: 'Science-Fiction & Fantastique' }]);
    expect(mockDb.genres.bulkPut).toHaveBeenCalledWith([
      { id: '10765', tmdbId: 10765, name: 'Science-Fiction & Fantastique' },
    ]);
  });
});
