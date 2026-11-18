import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SafeAreaDirective } from '../../../ui';

@Component({
  selector: 'app-bottom-dock',
  imports: [RouterLink, RouterLinkActive, SafeAreaDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bottom-dock.html',
})
export class BottomDockComponent {

}
