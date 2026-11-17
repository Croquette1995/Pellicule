import {Movie} from '@models/movie';

export interface ActorEntity {
  id?: string;           // ID TMDB
  tmdbId: number;
  name: string;
  profile_path: string | null;
}
