import { Component, input, output } from '@angular/core';
import { SafeResourceUrl } from '@angular/platform-browser';
import { Video } from '@models/media';

@Component({
  selector: 'app-movie-videos',
  standalone: true,
  imports: [],
  templateUrl: './movie-videos.html',
})
export class MovieVideos {
  videos = input.required<Video[]>();
  activeVideoIndex = input.required<number>();
  activeVideoUrl = input.required<SafeResourceUrl | null>();
  videoSelected = output<number>();
}
