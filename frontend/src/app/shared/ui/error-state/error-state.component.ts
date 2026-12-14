import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

type ErrorKind = 'auto' | 'connection' | 'forbidden' | 'not-found' | 'validation' | 'server';

@Component({
  selector: 'app-error-state',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './error-state.component.html',
  styleUrl: './error-state.component.scss'
})
export class ErrorStateComponent {
  @Input() title = '';
  @Input({ required: true }) message = '';
  @Input() kind: ErrorKind = 'auto';
  @Input() retryLabel = 'Try again';
  @Input() showRetry = true;
  @Output() retry = new EventEmitter<void>();

  get resolvedKind(): Exclude<ErrorKind, 'auto'> {
    if (this.kind !== 'auto') return this.kind;
    const value = this.message.toLowerCase();
    if (value.includes('connect') || value.includes('network') || value.includes('offline')) return 'connection';
    if (value.includes('permission') || value.includes('authorized') || value.includes('session')) return 'forbidden';
    if (value.includes('not be found') || value.includes('not found')) return 'not-found';
    if (value.includes('review') || value.includes('valid') || value.includes('required')) return 'validation';
    return 'server';
  }

  get icon(): string {
    return { connection: 'wifi-off', forbidden: 'lock', 'not-found': 'file-off', validation: 'alert-circle', server: 'server-off' }[this.resolvedKind];
  }

  get heading(): string {
    if (this.title) return this.title;
    return { connection: 'Connection unavailable', forbidden: 'Access unavailable', 'not-found': 'Content not found', validation: 'Check the information', server: 'Something went wrong' }[this.resolvedKind];
  }
}
