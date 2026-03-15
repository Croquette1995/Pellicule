import { Injectable } from '@angular/core';
import Dexie, {Table} from 'dexie';
import { MovieEntity } from '../models/entities/movie.entity';
import { ActorEntity } from '../models/entities/actor.entity';
import { MovieCast } from '../models/entities/movie-cast.entity';
import { UserMetadata } from '../models/entities/user-metadata';
import { GenreEntity } from '../models/entities/genre.entity';
import {dexieCloud} from 'dexie-cloud-addon';
import * as cloudConfig from '../../../dexie-cloud.json';
import {UnresolvedMovieEntity} from '../models/entities/unresolved-movie.entity';

@Injectable({
  providedIn: 'root',
})
export class AppDb extends Dexie {

  movies!: Table<MovieEntity>;
  actors!: Table<ActorEntity>;
  genres!: Table<GenreEntity>;
  movieCast!: Table<MovieCast>;
  userMetadata!: Table<UserMetadata>;
  unresolvedMovies!: Table<UnresolvedMovieEntity>;

  constructor() {
    super('MyCinemaDB', {addons : [dexieCloud]});


    this.version(24).stores({ // On incrémente la version !
      movies: 'id, tmdbId, title, *genreIds', // L'astérisque permet de chercher à l'intérieur du tableau
      genres: 'id, tmdbId, name',
      actors: 'id, tmdbId, name',
      movieCast: 'id, tmdbId, movieId, actorId',
      userMetadata: 'id, tmdbId, isOwned, isWatched, filePath',
      unresolvedMovies: 'id, fileName, title, year'
    });

    this.cloud.configure({
      databaseUrl: cloudConfig.dbUrl,
      requireAuth: false,
      customLoginGui: true,
    });
  }


}
