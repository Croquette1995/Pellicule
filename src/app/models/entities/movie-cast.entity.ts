export interface MovieCast {
  // Clé unique pour Dexie : "movieId_actorId"
  compositeKey: string; 
  movieId: number;
  actorId: number;
  characterName: string;
  order: number; // Pour savoir qui est la star (order 0, 1...)
}