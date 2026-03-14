import {Movie} from '../movie';

export interface UnresolvedMovieEntity {

  id?: string;
  filename: string;
  title: string;
  year: string | null;
  suggestions: Movie[];
}
