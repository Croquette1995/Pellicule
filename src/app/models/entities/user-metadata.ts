export interface UserMetadata {
  id?: string;
  tmdbId: number;
  isOwned: boolean;
  isWatched: boolean;
  personalRating: number | null;
  addedAt: Date;
  filePath?: string;    // Optionnel : stocker le nom du fichier d'origine
}
