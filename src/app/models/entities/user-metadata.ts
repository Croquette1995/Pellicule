export interface UserMetadata {
  movieId: number;      // Clé primaire
  isOwned: boolean;
  isWatched: boolean;
  personalRating: number | null;
  addedAt: Date;
  filePath?: string;    // Optionnel : stocker le nom du fichier d'origine
}