import { Injectable, signal } from '@angular/core';

export type SnackbarKind = 'error' | 'success' | 'warning' | 'info';

export interface SnackbarMessage {
  id: number;
  kind: SnackbarKind;
  title: string;
  message: string;
  duration: number;
}

@Injectable({ providedIn: 'root' })
export class SnackbarService {
  readonly current = signal<SnackbarMessage | null>(null);
  private timer?: ReturnType<typeof setTimeout>;
  private sequence = 0;

  error(message: string, title?: string, duration = 6000): void {
    this.show({ kind: 'error', title: title ?? this.defaultTitle('error'), message, duration });
  }

  success(message: string, title?: string, duration = 4000): void {
    this.show({ kind: 'success', title: title ?? this.defaultTitle('success'), message, duration });
  }

  warning(message: string, title?: string, duration = 5000): void {
    this.show({ kind: 'warning', title: title ?? this.defaultTitle('warning'), message, duration });
  }

  info(message: string, title = 'Information', duration = 4500): void {
    this.show({ kind: 'info', title, message, duration });
  }

  dismiss(id?: number): void {
    if (id !== undefined && this.current()?.id !== id) return;
    clearTimeout(this.timer);
    this.current.set(null);
  }

  private show(input: Omit<SnackbarMessage, 'id'>): void {
    clearTimeout(this.timer);
    const notification = { ...input, id: ++this.sequence };
    this.current.set(notification);
    this.timer = setTimeout(() => this.dismiss(notification.id), input.duration);
  }

  private defaultTitle(kind: SnackbarKind): string {
    const titles: Record<SnackbarKind, string> = {
      error: 'Operation failed',
      warning: 'Attention required',
      success: 'Completed successfully',
      info: 'Information'
    };
    return titles[kind];
  }
}
