import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ButtonComponent } from '../button/button.component';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-empty-state',
  imports: [CommonModule, ButtonComponent, IconComponent],
  templateUrl: './empty-state.component.html',
  styleUrl: './empty-state.component.scss'
})
export class EmptyStateComponent {

  @Input()
  icon = 'folder';

  @Input()
  title = 'No Data';

  @Input()
  description = '';

  @Input()
  buttonText = '';

  @Input()
  centered = true;

  @Output()
  action = new EventEmitter<void>();
}
