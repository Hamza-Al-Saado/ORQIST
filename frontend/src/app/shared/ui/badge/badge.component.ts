import { Component, Input } from '@angular/core';
import { BadgeSize, BadgeVariant } from './badge.types';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-badge',
  imports: [CommonModule],
  templateUrl: './badge.component.html',
  styleUrl: './badge.component.scss'
})
export class BadgeComponent {
  
  @Input()
  variant: BadgeVariant = 'neutral';

  @Input()
  size: BadgeSize = 'md';

  @Input()
  rounded = true;
}
