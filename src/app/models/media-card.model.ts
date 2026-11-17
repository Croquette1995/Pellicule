import { Movie } from './movie';
import { MovieEntity } from './entities/movie.entity';
import { TVShow } from './tv';

export type MediaType = 'movie' | 'tv' | 'person' | 'custom';

export interface MediaCardItem {
  id: string | number;
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
  rating?: number | null;
  badges?: string[];
  type?: MediaType;
  isOwned?: boolean;
  isWatched?: boolean;
  overview?: string;
  releaseDate?: string;
  raw?: any;
}

export function toMediaCardFromMovie(
  movie: Movie | MovieEntity | any,
  genresMap?: Map<number, string>,
  meta?: { isOwned?: boolean; isWatched?: boolean },
  posterUrl?: string | null
): MediaCardItem {
  const id = movie.tmdbId ?? movie.id;
  const genreIds: number[] = movie.genreIds ?? movie.genre_ids ?? [];
  const badges: string[] = genresMap
    ? genreIds.map((gid) => genresMap.get(gid)).filter((g): g is string => !!g)
    : [];
  const releaseDate: string = movie.release_date ?? '';
  const year = releaseDate ? releaseDate.slice(0, 4) : '';
  const rating: number | null = movie.vote_average ?? movie.votes ?? null;

  return {
    id,
    title: movie.title ?? '',
    subtitle: year,
    imageUrl: posterUrl ?? null,
    rating: rating !== null ? Math.round(rating * 10) / 10 : null,
    badges,
    type: 'movie',
    isOwned: meta?.isOwned ?? false,
    isWatched: meta?.isWatched ?? false,
    overview: movie.overview ?? '',
    releaseDate,
    raw: movie,
  };
}

export function toMediaCardFromTv(
  tv: TVShow | any,
  genresMap?: Map<number, string>,
  posterUrl?: string | null
): MediaCardItem {
  const genreIds: number[] = tv.genre_ids ?? [];
  const badges: string[] = genresMap
    ? genreIds.map((gid) => genresMap.get(gid)).filter((g): g is string => !!g)
    : [];
  const firstAirDate = tv.first_air_date ?? '';
  const year = firstAirDate ? firstAirDate.slice(0, 4) : '';
  const rating: number | null = tv.vote_average ?? null;

  return {
    id: tv.id,
    title: tv.name ?? '',
    subtitle: year,
    imageUrl: posterUrl ?? null,
    rating: rating !== null ? Math.round(rating * 10) / 10 : null,
    badges,
    type: 'tv',
    overview: tv.overview ?? '',
    releaseDate: firstAirDate,
    raw: tv,
  };
}

export function toMediaCardFromPerson(
  person: { id: number; name: string; profile_path?: string | null; known_for_department?: string; popularity?: number } | any,
  profileUrl?: string | null
): MediaCardItem {
  const department = person.known_for_department === 'Acting' ? 'Acteur' : (person.known_for_department ?? '');
  const rating: number | null = person.popularity ? Math.round(person.popularity * 10) / 10 : null;

  return {
    id: person.id,
    title: person.name ?? '',
    subtitle: department,
    imageUrl: profileUrl ?? null,
    rating,
    badges: department ? [department] : [],
    type: 'person',
    raw: person,
  };
}
