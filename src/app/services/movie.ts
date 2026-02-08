import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal, WritableSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ImageSize, PosterSize, BackdropSize, ProfileSize } from '../models/utils/image-sizes.types';
import { Movie, MovieDetails, MovieSearchResponse } from '../models/movie';
import { firstValueFrom, Observable } from 'rxjs';
import Fuse from 'fuse.js';
import { AppDb } from './database-service';
import { MovieEntity } from '../models/entities/movie.entity';

@Injectable({
  providedIn: 'root',
})
export class MovieService {
  private http: HttpClient = inject(HttpClient);
  private db = inject(AppDb);
  
  scanProgress = signal({ current: 0, total: 0, percentage: 0 });
  isScanning = signal(false);

  private apiKey = "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIyMWY0YTNlYTAxY2VlZWFlODgxZGRjMDFlNjBjMjU2NiIsIm5iZiI6MTc2NjkxMjMzNy43MjMsInN1YiI6IjY5NTBmMTUxMmY5MWI1OTgyNDcwZjJlZSIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.qOXtQN4PljtkW3Z-7I4hZdVTtQEHHpkct_Ms_5qUWlU";
  private language = "fr";
  private readonly IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/';

  searchQuery: WritableSignal<string> = signal<string>('');
  library = signal<MovieEntity[]>([]);
  isLoading = signal<boolean>(false);
  isLoading2 = signal<boolean>(false);

  moviesResource = rxResource({
    params: () => this.searchQuery(),
    stream: ({ params }) => {
      if (!params || params.trim() === '') {
        return this.http.get<MovieSearchResponse>('about:blank');
      }
      
      const url = `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(params)}&language=${this.language}`;
      return this.http.get<MovieSearchResponse>(url, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'accept': 'application/json'
        }
      });
    }
  });

  public searchMovie(query: string): void {
    this.searchQuery.set(query);
  }

  /**
   * Construit l'URL complète d'une image TMDB
   * @param path - Le chemin de l'image (poster_path, backdrop_path, profile_path, etc.)
   * @param size - La taille souhaitée (w92, w154, w185, w342, w500, w780, original)
   * @returns L'URL complète de l'image ou null si pas de path
   */
  public getImageUrl(path: string | null, size: ImageSize = 'w500'): string | null {
    if (!path) return null;
    return `${this.IMAGE_BASE_URL}${size}${path}`;
  }

  /**
   * Retourne l'URL de l'image poster
   */
  public getPosterUrl(posterPath: string | null, size: PosterSize = 'w500'): string | null {
    return this.getImageUrl(posterPath, size);
  }

  /**
   * Retourne l'URL de l'image backdrop
   */
  public getBackdropUrl(backdropPath: string | null, size: BackdropSize = 'w780'): string | null {
    return this.getImageUrl(backdropPath, size);
  }

  /**
   * Retourne l'URL de l'image de profil (acteur, réalisateur, etc.)
   */
  public getProfileUrl(profilePath: string | null, size: ProfileSize = 'w185'): string | null {
    return this.getImageUrl(profilePath, size);
  }

  // Movie details
  public getDetailsMovie(movieId: number): Observable<MovieDetails> {
    return this.http.get<MovieDetails>(
      `https://api.themoviedb.org/3/movie/${movieId}?language=${this.language}`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'accept': 'application/json'
        },
      })
  }

  private parseFileName(fileName: string): { title: string; year: string | null } {
    const regex = /^(.*?)\s*(?:\((\d{4})\))?\.(?:mkv|avi|mp4)$/i;
    const match = fileName.match(regex);
    
    if (match) {
      return {
        title: match[1].trim(),
        year: match[2] || null
      };
    }
    return { title: fileName, year: null };
  }

  private delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

  async searchMovieInApi(title: string, year: string | null): Promise<Movie | null> {
    try {
      const url = `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(title)}${year ? '&primary_release_year=' + year : ''}&language=${this.language}`;
      
      const response = await firstValueFrom(
        this.http.get<MovieSearchResponse>(url, {
          headers: { 
            'Authorization': `Bearer ${this.apiKey}`,
            'accept': 'application/json'
          }
        })
      );

      if (response.results?.length > 0) {
        const fuse = new Fuse(response.results, { keys: ['title'], threshold: 0.4 });
        const bestMatch = fuse.search(title)[0]?.item || response.results[0];
        return bestMatch;
      }
    } catch (e: any) {
      console.error(`❌ Erreur pour ${title}:`, e);
      if (e.status === 429) {
        console.warn("⚠️ Rate limit atteint, pause de 5 secondes...");
        await this.delay(5000);
      }
    }
    return null;
  }

  /**
   * Logique de recherche intelligente (équivalent de votre script Python)
   */
  async syncLocalLibrary(fileList: string[]) {
  if (this.isScanning()) return;
  this.isScanning.set(true);

  // --- ÉTAPE A : Récupérer le dictionnaire des genres une fois pour toutes ---
  try {
    const genreRes = await firstValueFrom(
      this.http.get<{ genres: { id: number, name: string }[] }>(
        `https://api.themoviedb.org/3/genre/movie/list?language=${this.language}`, 
        { headers: { 'Authorization': `Bearer ${this.apiKey}` } }
      )
    );
    // On remplit la table des genres pour tes futurs filtres
    await this.db.genres.bulkPut(genreRes.genres);
  } catch (e) {
    console.error("Impossible de récupérer les genres", e);
  }

  // --- ÉTAPE B : Limiter à 50 films ---
  const limitedList = fileList.slice(0, 50);
  const total = limitedList.length;
  let current = 0;

  for (const fileName of limitedList) {
    current++;
    this.scanProgress.set({
      current,
      total,
      percentage: Math.round((current / total) * 100)
    });

    const { title, year } = this.parseFileName(fileName);

    try {
      const alreadyIndexed = await this.db.userMetadata.where('filePath').equals(fileName).first();
      if (alreadyIndexed) continue;

      const movie = await this.searchMovieInApi(title, year);

      if (movie) {
        // movie contient déjà genre_ids[] ! Pas besoin de getDetailsMovie.
        // On sauve l'entité avec l'index multi-entry
        await this.db.movies.put({
          id: movie.id,
          title: movie.title,
          poster_path: movie.poster_path,
          release_date: movie.release_date,
          overview: movie.overview,
          votes: movie.vote_average,
          genreIds: movie.genre_ids // On stocke les IDs pour la performance
        });

        await this.db.userMetadata.put({
          movieId: movie.id,
          isOwned: true,
          isWatched: false,
          personalRating: null,
          addedAt: new Date(),
          filePath: fileName
        });

        await this.delay(100); // Petit délai de courtoisie
      }
    } catch (e: any) {
      if (e.status === 429) await this.delay(5000);
    }
  }

  this.isScanning.set(false);
  // On rafraîchit la bibliothèque après le scan
  await this.fetchAndUpdateLibrary();
}

  async fetchAndUpdateLibrary() {
    this.isLoading2.set(true);
    try {
      const movies = await this.db.movies.toArray();
      this.library.set(movies);
    } catch (error) {
      console.error("Erreur lors de la récupération de la bibliothèque:", error);
    } finally {
      this.isLoading2.set(false);
    }
  }
}

