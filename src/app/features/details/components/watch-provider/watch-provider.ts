import {Component, input, ChangeDetectionStrategy} from '@angular/core';
import {CountryWatchProvider} from '@models/watch-provider';

@Component({
  selector: 'app-watch-provider',
  imports: [],
  templateUrl: './watch-provider.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './watch-provider.scss',
})
export class WatchProvider {
  providers = input.required<CountryWatchProvider | null>();
  isLoading = input.required<boolean>();
}
