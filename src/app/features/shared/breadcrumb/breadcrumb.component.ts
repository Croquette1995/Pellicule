import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BreadcrumbService } from '@services/breadcrumb.service';

@Component({
  selector: 'app-breadcrumb',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './breadcrumb.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./breadcrumb.component.scss']
})
export class BreadcrumbComponent {
  protected breadcrumbService = inject(BreadcrumbService);
  protected breadcrumbs = this.breadcrumbService.getBreadcrumbs();
}
