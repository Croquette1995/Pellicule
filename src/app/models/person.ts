import { Movie } from "./movie";

export interface Person {
  adult: boolean;
  gender: number | null;
  id: number;
  known_for_department: string;
  name: string;
  original_name: string;
  popularity: number;
  profile_path: string | null;
  known_for: Movie[];
}

export interface PersonDetails extends Omit<Person, 'known_for'> {
  also_known_as: string[];
  biography: string;
  birthday: string | null;
  deathday: string | null;
  homepage: string | null;
  imdb_id: string | null;
  place_of_birth: string | null;
}

// ============ CAST & CREW ============
export interface Credits {
  id: number;
  cast: Cast[];
  crew: Crew[];
}

export interface Cast {
  adult: boolean;
  gender: number | null;
  id: number;
  known_for_department: string;
  name: string;
  original_name: string;
  popularity: number;
  profile_path: string | null;
  cast_id: number;
  character: string;
  credit_id: string;
  order: number;
}

export interface Crew {
  adult: boolean;
  gender: number | null;
  id: number;
  known_for_department: string;
  name: string;
  original_name: string;
  popularity: number;
  profile_path: string | null;
  credit_id: string;
  department: string;
  job: string;
}

// ============ SEARCH RESPONSE ============
export interface PersonSearchResponse {
  page: number;
  results: Person[];
  total_pages: number;
  total_results: number;
}

// À ajouter dans @models/person — credits filmographie

export interface PersonMovieCredit {
  id: number;
  title: string;
  character: string;
  poster_path: string | null;
  release_date: string;
  vote_average: number;
  popularity: number;
  job?: string;
}

export interface PersonMovieCreditsResponse {
  id: number;
  cast: PersonMovieCredit[];
  crew: PersonMovieCredit[];
}

export interface PersonTvCredit {
  id: number;
  name: string;
  character: string;
  poster_path: string | null;
  first_air_date: string;
  vote_average: number;
  popularity: number;
}

export interface PersonTvCreditsResponse {
  id: number;
  cast: PersonTvCredit[];
}
