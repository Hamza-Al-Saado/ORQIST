import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

import { ButtonComponent } from '../button/button.component';
import { AppModalComponent } from '../modal/modal.component';
import { ConfirmDialogVariant } from './confirm-dialog.types';

@Component({
    selector: 'app-confirm-dialog',
    standalone: true,
    imports: [CommonModule, AppModalComponent, ButtonComponent],
    templateUrl: './confirm-dialog.component.html',
    styleUrl: './confirm-dialog.component.scss'
})
export class ConfirmDialogComponent {
    @Input()
    isOpen = false;

    @Input()
    title = 'Confirm action';

    @Input()
    message = 'Are you sure you want to continue?';

    @Input()
    confirmLabel = 'Confirm';

    @Input()
    cancelLabel = 'Cancel';

    @Input()
    variant: ConfirmDialogVariant = 'primary';

    @Input()
    loading = false;

    @Output()
    confirmed = new EventEmitter<void>();

    @Output()
    cancelled = new EventEmitter<void>();

    get confirmButtonVariant(): 'primary' | 'danger' {
        return this.variant === 'danger' ? 'danger' : 'primary';
    }
}
