import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { SafeResourceUrl } from '@angular/platform-browser';
import { Video } from '@models/media';

@Component({
  selector: 'app-movie-videos',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './movie-videos.html',
})
export class MovieVideos {
  videos = input.required<Video[]>();
  activeVideoIndex = input.required<number>();
  activeVideoUrl = input.required<SafeResourceUrl | null>();
  videoSelected = output<number>();
}
