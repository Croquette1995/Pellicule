import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { MovieDetails, MovieSearchResponse } from '@models/movie';
import { SeasonDetails, TvDetails, TvSearchResponse } from '@models/tv';
import { Genre } from '@models/common';
import {
  Credits,
  PersonDetails,
  PersonMovieCreditsResponse,
  PersonSearchResponse,
  PersonTvCreditsResponse,
} from '@models/person';
import { Videos } from '@models/media';
import { MovieWatchProvidersResponse } from '@models/watch-provider';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ImageSize, PosterSize, BackdropSize, ProfileSize } from '@models/utils/image-sizes.types';
import { TmdbConfigService, TmdbNotConfiguredError } from './tmdb-config.service';

@Injectable({ providedIn: 'root' })
export class TmdbApi {
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly config = inject(TmdbConfigService);

  private readonly LANGUAGE = 'fr';
  private readonly IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/';

  private request<T>(path: string, params?: Record<string, string | number>): Observable<T> {
    if (!this.config.isConfigured()) {
      return throwError(() => new TmdbNotConfiguredError());
    }

    return this.http.get<T>(`${this.config.baseUrl()}${path}`, {
      params,
      headers: this.config.getHeaders(),
    });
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
    return this.request<MovieDetails>(`/movie/${movieId}`, { language: this.LANGUAGE });
  }

  getMoviePopular(page: number = 1): Observable<MovieSearchResponse> {
    return this.request<MovieSearchResponse>('/movie/popular', {
      language: this.LANGUAGE,
      page,
    });
  }

  getMovieNowPlaying(region: string = 'BE'): Observable<MovieSearchResponse> {
    return this.request<MovieSearchResponse>('/movie/now_playing', {
      language: this.LANGUAGE,
      region,
      page: '1',
    });
  }

  getMovieRecommendations(movieId: number): Observable<MovieSearchResponse> {
    return this.request<MovieSearchResponse>(`/movie/${movieId}/recommendations`, {
      language: this.LANGUAGE,
    });
  }

  getMovieCredits(movieId: number): Observable<Credits> {
    return this.request<Credits>(`/movie/${movieId}/credits`);
  }

  getMovieVideos(movieId: number): Observable<Videos> {
    return this.request<Videos>(`/movie/${movieId}/videos`, { language: this.LANGUAGE });
  }

  getMovieWatchProviders(movieId: number): Observable<MovieWatchProvidersResponse> {
    return this.request<MovieWatchProvidersResponse>(`/movie/${movieId}/watch/providers`);
  }

  // ============ RECHERCHE ============

  searchMovies(query: string): Observable<MovieSearchResponse> {
    return this.request<MovieSearchResponse>('/search/movie', {
      query,
      language: this.LANGUAGE,
    });
  }

  searchMovieByTitleAndYear(title: string, year?: string): Observable<MovieSearchResponse> {
    const params: Record<string, string> = { query: title, language: this.LANGUAGE };
    if (year) params['year'] = year;
    return this.request<MovieSearchResponse>('/search/movie', params);
  }

  searchPeople(query: string): Observable<PersonSearchResponse> {
    return this.request<PersonSearchResponse>('/search/person', {
      query,
      language: this.LANGUAGE,
    });
  }

  // ============ PEOPLE ============

  getPersonDetails(personId: number): Observable<PersonDetails> {
    return this.request<PersonDetails>(`/person/${personId}`, { language: this.LANGUAGE });
  }

  // ============ GENRES ============

  getGenres(): Observable<{ genres: { id: number; name: string }[] }> {
    return this.request<{ genres: { id: number; name: string }[] }>('/genre/movie/list', {
      language: this.LANGUAGE,
    });
  }

  getPersonMovieCredits(personId: number): Observable<PersonMovieCreditsResponse> {
    return this.request<PersonMovieCreditsResponse>(`/person/${personId}/movie_credits`, {
      language: this.LANGUAGE,
    });
  }

  getPersonTvCredits(personId: number): Observable<PersonTvCreditsResponse> {
    return this.request<PersonTvCreditsResponse>(`/person/${personId}/tv_credits`, {
      language: this.LANGUAGE,
    });
  }

  // ============ SÉRIES TV ============

  getTvPopular(page: number = 1): Observable<TvSearchResponse> {
    return this.request<TvSearchResponse>('/tv/popular', {
      language: this.LANGUAGE,
      page,
    });
  }

  getTvDetails(tvId: number): Observable<TvDetails> {
    return this.request<TvDetails>(`/tv/${tvId}`, { language: this.LANGUAGE });
  }

  searchTv(query: string, page: number = 1): Observable<TvSearchResponse> {
    return this.request<TvSearchResponse>('/search/tv', {
      query,
      language: this.LANGUAGE,
      page,
    });
  }

  getTvGenres(): Observable<{ genres: Genre[] }> {
    return this.request<{ genres: Genre[] }>('/genre/tv/list', { language: this.LANGUAGE });
  }

  getTvCredits(tvId: number): Observable<Credits> {
    return this.request<Credits>(`/tv/${tvId}/credits`, { language: this.LANGUAGE });
  }

  getTvVideos(tvId: number): Observable<Videos> {
    return this.request<Videos>(`/tv/${tvId}/videos`, { language: this.LANGUAGE });
  }

  getTvRecommendations(tvId: number): Observable<TvSearchResponse> {
    return this.request<TvSearchResponse>(`/tv/${tvId}/recommendations`, {
      language: this.LANGUAGE,
    });
  }

  getTvWatchProviders(tvId: number): Observable<MovieWatchProvidersResponse> {
    return this.request<MovieWatchProvidersResponse>(`/tv/${tvId}/watch/providers`);
  }

  getTvSeasonDetails(tvId: number, seasonNumber: number): Observable<SeasonDetails> {
    return this.request<SeasonDetails>(`/tv/${tvId}/season/${seasonNumber}`, {
      language: this.LANGUAGE,
    });
  }
}
