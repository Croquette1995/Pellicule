export type WatchContext = 'cinema' | 'home' | 'festival' | 'other';

export interface WatchLogEntity {
  id?: string; // Obligatoire : uuidv4() pour Dexie Cloud (jamais d'auto-increment)
  tmdbId: number;
  watchedAt: string; // ISO date YYYY-MM-DD
  rating: number | null;
  review: string; // Critique / notes personnelles
  favoriteQuote?: string;
  context?: WatchContext;
  isRewatch: boolean;
  createdAt: Date;
}
