import {Component, computed, inject, signal, ChangeDetectionStrategy} from '@angular/core';
import {MovieService} from '@services/movie';
import {DemoService} from '@services/demo.service';
import {AuthService} from '@services/authService';
import {FeaturedMovieComponent} from './components/featured-movie/featured-movie';
import {PopularMoviesComponent} from './components/popular-movies/popular-movies';
import {NowPlayingComponent} from './components/now-playing/now-playing';
import {TrendingPeopleComponent} from './components/trending-people/trending-people';
import {SearchBarComponent} from './components/search-bar/search-bar';
import {ButtonComponent} from '../../ui';

@Component({
  selector: 'app-home',
  imports: [
    FeaturedMovieComponent,
    PopularMoviesComponent,
    NowPlayingComponent,
    TrendingPeopleComponent,
    SearchBarComponent,
    ButtonComponent,
  ],
  templateUrl: './home.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './home.scss',
})
export class HomeComponent {

  protected movieService = inject(MovieService);
  protected readonly demo = inject(DemoService);
  protected readonly auth = inject(AuthService);
  protected searchBarOpen = signal(false);

  protected moviesPopular = this.movieService.popularMoviesResource;
  protected moviesInBelgium = this.movieService.nowPlayingResource;
  protected trendingPeople = this.movieService.trendingPeopleResource;

  protected readonly showDemoCallout = computed(
    () =>
      !this.demo.isDemoActive() &&
      !this.auth.isLoggedIn() &&
      (this.movieService.allMetadataResource.value()?.length ?? 0) === 0
  );

  constructor() {}

  protected featuredMovie = computed(() => {
    const movies = this.moviesPopular.value();
    return movies && movies.length > 0 ? movies[0] : null;
  });

  protected onStartDemo(): void {
    void this.demo.activateDemo();
  }
}
