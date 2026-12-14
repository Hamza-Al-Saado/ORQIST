import { CommonModule, Location } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-access-denied',
  standalone: true,
  imports: [CommonModule, RouterLink, IconComponent],
  templateUrl: './access-denied.component.html',
  styleUrl: './access-denied.component.scss'
})
export class AccessDeniedComponent {
  private readonly location = inject(Location);
  private readonly route = inject(ActivatedRoute);

  readonly attemptedUrl = this.route.snapshot.queryParamMap.get('from');

  goBack(): void {
    this.location.back();
  }
}
