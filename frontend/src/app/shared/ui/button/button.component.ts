import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-button',
  imports: [],
  standalone: true,
  templateUrl: './button.component.html',
  styleUrl: './button.component.scss'
})
export class ButtonComponent {
  @Input()
  variant:
    | 'primary'
    | 'secondary'
    | 'danger'
    | 'ghost'
    = 'primary';

  @Input()
  size:
    | 'sm'
    | 'md'
    | 'lg'
    = 'md';

  @Input()
  loading = false;

  @Input()
  disabled = false;

  @Input()
  fullWidth = false;

}
