import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-icon',
  imports: [CommonModule],
  templateUrl: './icon.component.html',
  styleUrl: './icon.component.scss'
})
export class IconComponent {
  
  @Input()
  name = '';

  @Input()
  size:
    'sm'
    | 'md'
    | 'lg'
    | number = 'md';

  @Input()
  stroke = 2;

  get iconSize(): string {

    if (typeof this.size === 'number') {
      return `${this.size}px`;
    }

    switch (this.size) {

      case 'sm':
        return '16px';

      case 'lg':
        return '24px';

      default:
        return '20px';

    }

  }

}
