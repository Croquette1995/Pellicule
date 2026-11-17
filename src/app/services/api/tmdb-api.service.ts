import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Movie, MovieDetails, MovieSearchResponse } from '@models/movie';
import { SeasonDetails, TvDetails, TvSearchResponse } from '@models/tv';
import { Genre } from '@models/common';
import {
  Credits,
  PersonDetails,
  PersonMovieCreditsResponse,
  PersonSearchResponse,
  PersonTvCreditsResponse
} from '@models/person';
import { Videos } from '@models/media';
import { MovieWatchProvidersResponse } from '@models/watch-provider';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ImageSize, PosterSize, BackdropSize, ProfileSize } from '@models/utils/image-sizes.types';

@Injectable({ providedIn: 'root' })
export class TmdbApi {

  private http = inject(HttpClient);
  private sanitizer = inject(DomSanitizer);

  private readonly API_KEY = "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIyMWY0YTNlYTAxY2VlZWFlODgxZGRjMDFlNjBjMjU2NiIsIm5iZiI6MTc2NjkxMjMzNy43MjMsInN1YiI6IjY5NTBmMTUxMmY5MWI1OTgyNDcwZjJlZSIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.qOXtQN4PljtkW3Z-7I4hZdVTtQEHHpkct_Ms_5qUWlU";
  private readonly LANGUAGE = 'fr';
  private readonly IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/';
  private readonly BASE_URL = 'https://api.themoviedb.org/3';

  private get headers() {
    return {
      'Authorization': `Bearer ${this.API_KEY}`,
      'accept': 'application/json'
    };
  }

  // ============ IMAGES ============

  getImageUrl(path: string | null, size: ImageSize = 'w500'): string | null {
    if (!path) return null;
    return `${this.IMAGE_BASE_URL}${size}${path}`;
  }

  getPosterUrl(path: string | null, size: PosterSize = 'w500'): string | null {
    return this.getImageUrl(path, size);
  }

  getBackdropUrl(path: string | null, size: BackdropSize = 'w780'): string | null {
    return this.getImageUrl(path, size);
  }

  getProfileUrl(path: string | null, size: ProfileSize = 'w185'): string | null {
    return this.getImageUrl(path, size);
  }

  getSafeVideoUrl(key: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube.com/embed/${key}?rel=0&showinfo=0`
    );
  }

  // ============ FILMS ============

  getMovieDetails(movieId: number): Observable<MovieDetails> {
    return this.http.get<MovieDetails>(
      `${this.BASE_URL}/movie/${movieId}`,
      { params: { language: this.LANGUAGE }, headers: this.headers }
    );
  }

  getMoviePopular(page: number = 1): Observable<MovieSearchResponse> {
    return this.http.get<MovieSearchResponse>(
      `${this.BASE_URL}/movie/popular`,
      { params: { language: this.LANGUAGE, page }, headers: this.headers }
    );
  }

  getMovieNowPlaying(region: string = 'BE'): Observable<MovieSearchResponse> {
    return this.http.get<MovieSearchResponse>(
      `${this.BASE_URL}/movie/now_playing`,
      { params: { language: this.LANGUAGE, region, page: '1' }, headers: this.headers }
    );
  }

  getMovieRecommendations(movieId: number): Observable<MovieSearchResponse> {
    return this.http.get<MovieSearchResponse>(
      `${this.BASE_URL}/movie/${movieId}/recommendations`,
      { params: { language: this.LANGUAGE }, headers: this.headers }
    );
  }

  getMovieCredits(movieId: number): Observable<Credits> {
    return this.http.get<Credits>(
      `${this.BASE_URL}/movie/${movieId}/credits`,
      { headers: this.headers }
    );
  }

  getMovieVideos(movieId: number): Observable<Videos> {
    return this.http.get<Videos>(
      `${this.BASE_URL}/movie/${movieId}/videos`,
      { params: { language: this.LANGUAGE }, headers: this.headers }
    );
  }

  getMovieWatchProviders(movieId: number): Observable<MovieWatchProvidersResponse> {
    return this.http.get<MovieWatchProvidersResponse>(
      `${this.BASE_URL}/movie/${movieId}/watch/providers`,
      { headers: this.headers }
    );
  }


  // ============ RECHERCHE ============

  searchMovies(query: string): Observable<MovieSearchResponse> {
    return this.http.get<MovieSearchResponse>(
      `${this.BASE_URL}/search/movie`,
      { params: { query, language: this.LANGUAGE }, headers: this.headers }
    );
  }

  searchMovieByTitleAndYear(title: string, year?: string): Observable<MovieSearchResponse> {
    const params: Record<string, string> = { query: title, language: this.LANGUAGE };
    if (year) params['year'] = year;
    return this.http.get<MovieSearchResponse>(
      `${this.BASE_URL}/search/movie`,
      { params, headers: this.headers }
    );
  }

  searchPeople(query: string): Observable<PersonSearchResponse> {
    return this.http.get<PersonSearchResponse>(
      `${this.BASE_URL}/search/person`,
      { params: { query, language: this.LANGUAGE }, headers: this.headers }
    );
  }

  // ============ PEOPLE ============

  getPersonDetails(personId: number): Observable<PersonDetails> {
    return this.http.get<PersonDetails>(
      `${this.BASE_URL}/person/${personId}`,
      { params: { language: this.LANGUAGE }, headers: this.headers }
    );
  }

  // ============ GENRES ============

  getGenres(): Observable<{ genres: { id: number; name: string }[] }> {
    return this.http.get<{ genres: { id: number; name: string }[] }>(
      `${this.BASE_URL}/genre/movie/list`,
      { params: { language: this.LANGUAGE }, headers: this.headers }
    );
  }

  getPersonMovieCredits(personId: number): Observable<PersonMovieCreditsResponse> {
    return this.http.get<PersonMovieCreditsResponse>(
      `${this.BASE_URL}/person/${personId}/movie_credits`,
      { params: { language: this.LANGUAGE }, headers: this.headers }
    );
  }

  getPersonTvCredits(personId: number): Observable<PersonTvCreditsResponse> {
    return this.http.get<PersonTvCreditsResponse>(
      `${this.BASE_URL}/person/${personId}/tv_credits`,
      { params: { language: this.LANGUAGE }, headers: this.headers }
    );
  }

  // ============ SÉRIES TV ============

  getTvPopular(page: number = 1): Observable<TvSearchResponse> {
    return this.http.get<TvSearchResponse>(
      `${this.BASE_URL}/tv/popular`,
      { params: { language: this.LANGUAGE, page }, headers: this.headers }
    );
  }

  getTvDetails(tvId: number): Observable<TvDetails> {
    return this.http.get<TvDetails>(
      `${this.BASE_URL}/tv/${tvId}`,
      { params: { language: this.LANGUAGE }, headers: this.headers }
    );
  }

  searchTv(query: string, page: number = 1): Observable<TvSearchResponse> {
    return this.http.get<TvSearchResponse>(
      `${this.BASE_URL}/search/tv`,
      { params: { query, language: this.LANGUAGE, page }, headers: this.headers }
    );
  }

  getTvGenres(): Observable<{ genres: Genre[] }> {
    return this.http.get<{ genres: Genre[] }>(
      `${this.BASE_URL}/genre/tv/list`,
      { params: { language: this.LANGUAGE }, headers: this.headers }
    );
  }

  getTvCredits(tvId: number): Observable<Credits> {
    return this.http.get<Credits>(
      `${this.BASE_URL}/tv/${tvId}/credits`,
      { params: { language: this.LANGUAGE }, headers: this.headers }
    );
  }

  getTvVideos(tvId: number): Observable<Videos> {
    return this.http.get<Videos>(
      `${this.BASE_URL}/tv/${tvId}/videos`,
      { params: { language: this.LANGUAGE }, headers: this.headers }
    );
  }

  getTvRecommendations(tvId: number): Observable<TvSearchResponse> {
    return this.http.get<TvSearchResponse>(
      `${this.BASE_URL}/tv/${tvId}/recommendations`,
      { params: { language: this.LANGUAGE }, headers: this.headers }
    );
  }

  getTvWatchProviders(tvId: number): Observable<MovieWatchProvidersResponse> {
    return this.http.get<MovieWatchProvidersResponse>(
      `${this.BASE_URL}/tv/${tvId}/watch/providers`,
      { headers: this.headers }
    );
  }

  getTvSeasonDetails(tvId: number, seasonNumber: number): Observable<SeasonDetails> {
    return this.http.get<SeasonDetails>(
      `${this.BASE_URL}/tv/${tvId}/season/${seasonNumber}`,
      { params: { language: this.LANGUAGE }, headers: this.headers }
    );
  }
}
