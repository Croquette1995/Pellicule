import { Injectable } from '@angular/core';
import Dexie, {Table} from 'dexie';
import { MovieEntity } from '../models/entities/movie.entity';
import { ActorEntity } from '../models/entities/actor.entity';
import { MovieCast } from '../models/entities/movie-cast.entity';
import { UserMetadata } from '../models/entities/user-metadata';
import { GenreEntity } from '../models/entities/genre.entity';

@Injectable({
  providedIn: 'root',
})
export class AppDb extends Dexie {

  movies!: Table<MovieEntity>;
  actors!: Table<ActorEntity>;
  genres!: Table<GenreEntity>;
  movieCast!: Table<MovieCast>;
  userMetadata!: Table<UserMetadata>;

  constructor() {
    super('MyCinemaDB');
    
    // Définition des index (les champs sur lesquels on pourra faire des .where())
    // this.version(1).stores({
    //   movies: 'id, title',
    //   actors: 'id, name',
    //   movieCast: 'compositeKey, movieId, actorId',
    //   userMetadata: 'movieId, isOwned, isWatched, filePath'
    // });

    this.version(2).stores({ // On incrémente la version !
      movies: 'id, title, *genreIds', // L'astérisque permet de chercher à l'intérieur du tableau
      genres: 'id, name',
      actors: 'id, name',
      movieCast: 'compositeKey, movieId, actorId',
      userMetadata: 'movieId, isOwned, isWatched, filePath'
    });
  }

  
}
