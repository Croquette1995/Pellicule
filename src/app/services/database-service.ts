import { Injectable } from '@angular/core';
import Dexie, {Table} from 'dexie';
import { MovieEntity } from '../models/entities/movie.entity';
import { UserMetadata } from '../models/entities/user-metadata';
import { GenreEntity } from '../models/entities/genre.entity';
import { TvShowEntity } from '../models/entities/tv-show.entity';
import { TvMetadata } from '../models/entities/tv-metadata';
import {dexieCloud} from 'dexie-cloud-addon';
import * as cloudConfig from '../../../dexie-cloud.json';
import {UnresolvedMovieEntity} from '../models/entities/unresolved-movie.entity';

@Injectable({
  providedIn: 'root',
})
export class AppDb extends Dexie {

  movies!: Table<MovieEntity>;
  genres!: Table<GenreEntity>;
  userMetadata!: Table<UserMetadata>;
  unresolvedMovies!: Table<UnresolvedMovieEntity>;
  tvShows!: Table<TvShowEntity>;
  tvMetadata!: Table<TvMetadata>;

  constructor() {
    super('MyCinemaDB', {addons : [dexieCloud]});


    this.version(25).stores({ // On incrémente la version !
      movies: 'id, tmdbId, title, *genreIds', // L'astérisque permet de chercher à l'intérieur du tableau
      genres: 'id, tmdbId, name',
      userMetadata: 'id, tmdbId, isOwned, isWatched, filePath',
      unresolvedMovies: 'id, fileName, title, year'
    });

    this.version(26).stores({
      movies: 'id, tmdbId, title, *genreIds',
      genres: 'id, tmdbId, name',
      userMetadata: 'id, tmdbId, isOwned, isWatched, filePath',
      unresolvedMovies: 'id, fileName, title, year',
      tvShows: 'id, tmdbId, name, *genreIds',
      tvMetadata: 'id, tmdbId, status, *watchedEpisodes, isOwned'
    });

    this.cloud.configure({
      databaseUrl: cloudConfig.dbUrl,
      requireAuth: false,
      customLoginGui: true,
    });
  }


}
