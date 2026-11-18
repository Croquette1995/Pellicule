export type TvWatchStatus = 'to_watch' | 'watching' | 'completed';

export interface TvMetadata {
  id?: string;
  tmdbId: number;
  isOwned: boolean;
  status: TvWatchStatus;
  watchedEpisodes: string[];
  personalRating: number | null;
  addedAt: Date;
}
