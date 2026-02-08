import { Component, inject, input, OnInit } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MovieService } from '../../services/movie';
import { AsyncPipe, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Observable, switchMap } from 'rxjs';

@Component({
  selector: 'app-details',
  imports: [CurrencyPipe, DatePipe, AsyncPipe],
  templateUrl: './details.html',
  styleUrl: './details.scss',
})
export class DetailsComponent implements OnInit {
  private movieService = inject(MovieService);
  private route = inject(ActivatedRoute);
  
  movie$!: Observable<any>;
  
  ngOnInit() {
    this.movie$ = this.route.paramMap.pipe(
      switchMap(params => {
        const id = params.get('id');
        return this.movieService.getDetailsMovie(Number(id));
      })
    );
  }
}
