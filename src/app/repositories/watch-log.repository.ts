import { Injectable, inject } from '@angular/core';
import { liveQuery } from 'dexie';
import { from, Observable } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';
import { AppDb } from '@services/database-service';
import { WatchLogEntity } from '@models/entities/watch-log.entity';

/**
 * Trie les visionnages du plus récent au plus ancien (date ISO, puis createdAt en départage).
 */
export function sortWatchLogsDesc(logs: readonly WatchLogEntity[]): WatchLogEntity[] {
  return [...logs].sort((a, b) => {
    const dateCmp = b.watchedAt.localeCompare(a.watchedAt);
    if (dateCmp !== 0) {
      return dateCmp;
    }
    const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return timeB - timeA;
  });
}

@Injectable({ providedIn: 'root' })
export class WatchLogRepository {
  private readonly db = inject(AppDb);

  getAllLogs$(): Observable<WatchLogEntity[]> {
    return from(
      liveQuery(async () => {
        const logs = await this.db.watchLogs.toArray();
        return sortWatchLogsDesc(logs);
      })
    );
  }

  getLogsByTmdbId$(tmdbId: number): Observable<WatchLogEntity[]> {
    return from(
      liveQuery(async () => {
        const logs = await this.db.watchLogs.where('tmdbId').equals(tmdbId).toArray();
        return sortWatchLogsDesc(logs);
      })
    );
  }

  async getLogsByTmdbId(tmdbId: number): Promise<WatchLogEntity[]> {
    const logs = await this.db.watchLogs.where('tmdbId').equals(tmdbId).toArray();
    return sortWatchLogsDesc(logs);
  }

  async getLogById(id: string): Promise<WatchLogEntity | undefined> {
    return this.db.watchLogs.get(id);
  }

  async addLog(
    data: Omit<WatchLogEntity, 'id' | 'createdAt'> & { createdAt?: Date }
  ): Promise<WatchLogEntity> {
    const entity: WatchLogEntity = {
      ...data,
      id: uuidv4(),
      createdAt: data.createdAt ?? new Date(),
    };
    await this.db.watchLogs.add(entity);
    return entity;
  }

  async updateLog(id: string, changes: Partial<Omit<WatchLogEntity, 'id'>>): Promise<void> {
    await this.db.watchLogs.update(id, changes);
  }

  async deleteLog(id: string): Promise<void> {
    await this.db.watchLogs.delete(id);
  }
}
