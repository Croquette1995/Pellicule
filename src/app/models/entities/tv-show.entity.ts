export interface TvShowEntity {
  id?: string;
  tmdbId: number;
  name: string;
  poster_path: string | null;
  first_air_date: string;
  overview: string;
  votes: number;
  genreIds: number[];
  numberOfSeasons?: number;
  numberOfEpisodes?: number;
}
