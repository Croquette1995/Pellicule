import {Injectable, signal, computed, inject, resource} from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { Movie, MovieDetails, MovieSearchResponse } from '../models/movie';
import { Credits, PersonDetails, PersonSearchResponse } from '../models/person';
import { Images, Videos } from '../models/media';
import { AppDb } from './database-service';
import { MovieEntity } from '../models/entities/movie.entity';
import { UserMetadata } from '../models/entities/user-metadata';
import { MovieCast } from '../models/entities/movie-cast.entity';
import { ActorEntity } from '../models/entities/actor.entity';
import { GenreEntity } from '../models/entities/genre.entity';
import { TMDBConfiguration } from '../models/utils/tmdb-config';
import { ImageSize, PosterSize, BackdropSize, ProfileSize } from '../models/utils/image-sizes.types';

@Injectable({
  providedIn: 'root',
})
export class MovieService {
  private http: HttpClient = inject(HttpClient);
  private db = inject(AppDb);

  scanProgress = signal({ current: 0, total: 0, percentage: 0 });
  isScanning = signal(false);
  failedMovies = signal<{ fileName: string; title: string; year: string | null }[]>([]);

  private apiKey = "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIyMWY0YTNlYTAxY2VlZWFlODgxZGRjMDFlNjBjMjU2NiIsIm5iZiI6MTc2NjkxMjMzNy43MjMsInN1YiI6IjY5NTBmMTUxMmY5MWI1OTgyNDcwZjJlZSIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.qOXtQN4PljtkW3Z-7I4hZdVTtQEHHpkct_Ms_5qUWlU";
  private language = "fr";
  private readonly IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/';

  // Configuration de l'API TMDB
  private config$ = this.http.get<TMDBConfiguration>('https://api.themoviedb.org/3/configuration', {
    headers: {
      'Authorization': `Bearer ${this.apiKey}`,
      'accept': 'application/json'
    }
  });

  moviesResource = resource({
    params: () => this.moviesParams(),
    loader: async ({ params }) => {
      const response = await firstValueFrom(
        this.http.get<MovieSearchResponse>(
          `https://api.themoviedb.org/3/movie/popular?language=${this.language}&page=${params.page}`,
          { headers: { 'Authorization': `Bearer ${this.apiKey}` } }
        )
      );
      return response.results;
    }
  });

  moviesParams = signal({ page: 1 });

  // Signal pour la recherche
  searchQuery = signal<string>('');

  // Signal pour la bibliothèque
  library = signal<MovieEntity[]>([]);
  isLoading2 = signal<boolean>(false);

  // Méthodes existantes
  public searchMovie(query: string): void {
    this.searchQuery.set(query);
  }

  public getImageUrl(path: string | null, size: ImageSize = 'w500'): string | null {
    if (!path) return null;
    return `${this.IMAGE_BASE_URL}${size}${path}`;
  }

  public getPosterUrl(posterPath: string | null, size: PosterSize = 'w500'): string | null {
    return this.getImageUrl(posterPath, size);
  }

  public getBackdropUrl(backdropPath: string | null, size: BackdropSize = 'w780'): string | null {
    return this.getImageUrl(backdropPath, size);
  }

  public getProfileUrl(profilePath: string | null, size: ProfileSize = 'w185'): string | null {
    return this.getImageUrl(profilePath, size);
  }

  public getDetailsMovie(movieId: number): Observable<MovieDetails> {
    return this.http.get<MovieDetails>(
      `https://api.themoviedb.org/3/movie/${movieId}?language=${this.language}`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'accept': 'application/json'
        },
      });
  }

  // Méthode pour obtenir les recommandations de films
  public getMovieRecommendations(movieId: number): Observable<MovieSearchResponse> {
    return this.http.get<MovieSearchResponse>(
      `https://api.themoviedb.org/3/movie/${movieId}/recommendations?language=${this.language}`,
      {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'accept': 'application/json'
        }
      }
    );
  }

  // NOUVELLES MÉTHODES POUR LE CASTING ET ACTEURS

  /**
   * Récupère le casting complet d'un film
   * @param movieId L'ID du film
   * @returns Observable<Credits> contenant le casting et l'équipe technique
   */
  public getMovieCast(movieId: number): Observable<Credits> {
    return this.http.get<Credits>(
      `https://api.themoviedb.org/3/movie/${movieId}/credits`,
      {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'accept': 'application/json'
        }
      }
    );
  }

  /**
   * Récupère les détails complets d'un acteur/réalisateur
   * @param actorId L'ID de la personne
   * @returns Observable<PersonDetails> avec les détails complets
   */
  public getActorDetails(actorId: number): Observable<PersonDetails> {
    return this.http.get<PersonDetails>(
      `https://api.themoviedb.org/3/person/${actorId}?language=${this.language}`,
      {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'accept': 'application/json'
        }
      }
    );
  }

  /**
   * Recherche des acteurs/personnes par nom
   * @param query Le terme de recherche
   * @returns Observable<PersonSearchResponse> avec les résultats de recherche
   */
  public searchActors(query: string): Observable<PersonSearchResponse> {
    const params = new HttpParams()
      .set('query', encodeURIComponent(query))
      .set('language', this.language);

    return this.http.get<PersonSearchResponse>(
      `https://api.themoviedb.org/3/search/person`,
      {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'accept': 'application/json'
        },
        params
      }
    );
  }

  // Méthodes existantes (inchangées)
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
      const url = `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(title)}${year ? `&year=${year}` : ''}&language=${this.language}`;

      const response = await firstValueFrom(
        this.http.get<MovieSearchResponse>(url, {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'accept': 'application/json'
          }
        })
      );

      return response.results.length > 0 ? response.results[0] : null;
    } catch (error) {
      console.error('Erreur lors de la recherche du film:', error);
      return null;
    }
  }

  async syncLocalLibrary(fileList: string[]) {
    if (this.isScanning()) return;
    this.isScanning.set(true);
    this.failedMovies.set([]); // Réinitialiser les films échoués

    // --- ÉTAPE A : Récupérer le dictionnaire des genres une fois pour toutes ---
    try {
      const genreRes = await firstValueFrom(
        this.http.get<{ genres: { id: number, name: string }[] }>(
          `https://api.themoviedb.org/3/genre/movie/list?language=${this.language}`,
          { headers: { 'Authorization': `Bearer ${this.apiKey}` } }
        )
      );
      await this.db.genres.bulkPut(genreRes.genres.map(g => ({ id: g.id, name: g.name })));
    } catch (error) {
      console.error('Erreur lors de la récupération des genres:', error);
    }

    // --- ÉTAPE B : Parcourir chaque fichier et chercher le film correspondant ---
    for (let i = 0; i < fileList.length; i++) {
      const fileName = fileList[i];
      const { title, year } = this.parseFileName(fileName);

      try {
        const movie = await this.searchMovieInApi(title, year);
        if (movie) {
          // --- ÉTAPE C : Récupérer les détails complets du film ---
          const details = await firstValueFrom(
            this.http.get<MovieDetails>(
              `https://api.themoviedb.org/3/movie/${movie.id}?language=${this.language}`,
              { headers: { 'Authorization': `Bearer ${this.apiKey}` } }
            )
          );

          // --- ÉTAPE D : Stocker les données dans Dexie ---
          await this.db.transaction('rw', [this.db.movies, this.db.userMetadata], async () => {
            // Vérifier si le film existe déjà
            const existingMovie = await this.db.movies.where('id').equals(movie.id).first();

            if (!existingMovie) {
              // Insérer le film
              await this.db.movies.add({
                id: movie.id,
                title: details.title,
                poster_path: details.poster_path,
                release_date: details.release_date,
                overview: details.overview,
                votes: details.vote_average,
                genreIds: details.genres.map(g => g.id)
              });
            }

            // Insérer ou mettre à jour les métadonnées utilisateur
            await this.db.userMetadata.put({
              movieId: movie.id,
              isOwned: true,
              isWatched: false,
              personalRating: null,
              addedAt: new Date(),
              filePath: fileName
            });
          });

          // Mettre à jour la progression
          this.scanProgress.set({
            current: i + 1,
            total: fileList.length,
            percentage: Math.round(((i + 1) / fileList.length) * 100)
          });

          // Petite pause pour ne pas surcharger l'API
          await this.delay(200);
        } else {
          // Ajouter le film échoué au signal
          this.failedMovies.update(failed => [...failed, { fileName, title, year }]);
        }
      } catch (error) {
        console.error(`Erreur lors du traitement du fichier ${fileName}:`, error);
        // Ajouter le film échoué au signal
        this.failedMovies.update(failed => [...failed, { fileName, title, year }]);
      }
    }

    this.isScanning.set(false);
    this.scanProgress.set({ current: 0, total: 0, percentage: 0 });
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
