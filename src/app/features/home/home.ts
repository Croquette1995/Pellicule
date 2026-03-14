import {Component, computed, inject} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import {MovieService} from '@services/movie';
import {FeaturedMovieComponent} from './components/featured-movie/featured-movie';
import {PopularMoviesComponent} from './components/popular-movies/popular-movies';
import {NowPlayingComponent} from './components/now-playing/now-playing';
import {TrendingPeopleComponent} from './components/trending-people/trending-people';

@Component({
  selector: 'app-home',
  imports: [MatButtonModule, MatCardModule, MatIconModule, FeaturedMovieComponent, PopularMoviesComponent, NowPlayingComponent, TrendingPeopleComponent],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class HomeComponent {

  protected movieService = inject(MovieService);

  protected moviesPopular = this.movieService.popularMoviesResource;
  protected moviesInBelgium = this.movieService.nowPlayingResource;
  protected trendingPeople = this.movieService.trendingPeopleResource;

  constructor() {}

  protected featuredMovie = computed(() => {
    const movies = this.moviesPopular.value();
    return movies && movies.length > 0 ? movies[0] : null;
  });


}
