import { CommonModule } from '@angular/common';
import { Component, HostBinding, Input } from '@angular/core';
import { CardPadding, CardVariant } from './card.types';

@Component({
  selector: 'app-card',
  imports: [CommonModule],
  templateUrl: './card.component.html',
  styleUrl: './card.component.scss'
})
export class CardComponent {
  
  @Input()
  variant: CardVariant = 'default';

  @Input()
  padding: CardPadding = 'md';

  @Input()
  hoverable = false;

  @Input()
  clickable = false;

  @Input()
  fullWidth = true;

  @HostBinding('class.full-width')
  get isFullWidth(): boolean {

    return this.fullWidth;

  }

}
