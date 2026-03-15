export interface MovieCast {
  id?: string;
  compositeKey: string;
  movieId: number;
  actorId: number;
  characterName: string;
  order: number; // Pour savoir qui est la star (order 0, 1...)
}
