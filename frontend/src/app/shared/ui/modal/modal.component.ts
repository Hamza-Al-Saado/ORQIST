import { CommonModule, DOCUMENT } from '@angular/common';
import {
  Component,
  EventEmitter,
  HostListener,
  Inject,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges
} from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { ModalSize } from './modal.types';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule, IconComponent],
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.scss'
})
export class AppModalComponent implements OnChanges, OnDestroy {
  private static openModalCount = 0;
  private readonly titleId = `app-modal-title-${Math.random().toString(36).slice(2)}`;
  private isScrollLocked = false;

  @Input()
  isOpen = false;

  @Input()
  title = '';

  @Input()
  size: ModalSize = 'md';

  @Input()
  showCloseButton = true;

  @Input()
  closeOnOverlayClick = true;

  @Output()
  onClose = new EventEmitter<void>();

  constructor(@Inject(DOCUMENT) private document: Document) {}

  get labelledBy(): string {
    return this.titleId;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ('isOpen' in changes) {
      this.syncBodyScrollLock();
    }
  }

  ngOnDestroy(): void {
    this.unlockBodyScroll();
  }

  @HostListener('document:keydown.escape')
  handleEscape(): void {
    if (this.isOpen) {
      this.close();
    }
  }

  handleOverlayClick(event: MouseEvent): void {
    if (this.closeOnOverlayClick && event.target === event.currentTarget) {
      this.close();
    }
  }

  close(): void {
    this.onClose.emit();
  }

  private syncBodyScrollLock(): void {
    if (this.isOpen) {
      this.lockBodyScroll();
      return;
    }

    this.unlockBodyScroll();
  }

  private lockBodyScroll(): void {
    if (this.isScrollLocked) {
      return;
    }

    AppModalComponent.openModalCount += 1;
    this.document.body.style.overflow = 'hidden';
    this.isScrollLocked = true;
  }

  private unlockBodyScroll(): void {
    if (!this.isScrollLocked) {
      return;
    }

    AppModalComponent.openModalCount = Math.max(
      0,
      AppModalComponent.openModalCount - 1
    );

    if (AppModalComponent.openModalCount === 0) {
      this.document.body.style.overflow = '';
    }

    this.isScrollLocked = false;
  }
}
