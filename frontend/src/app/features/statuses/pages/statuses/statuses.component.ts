import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AppModalComponent } from "../../../../shared/ui/modal/modal.component";
import { ButtonComponent } from '../../../../shared/ui/button/button.component';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { InputComponent } from '../../../../shared/ui/input/input.component';
import { ItemsToolbarComponent } from "../../../../shared/components/items-toolbar/items-toolbar.component";
import { CreateStatusRequest, TaskStatus } from '../../models/status.model';
import { StatusService } from '../../services/status.service';
import { ConfirmDialogComponent } from '../../../../shared/ui/confirm-dialog/confirm-dialog.component';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { DataTableCellDirective } from '../../../../shared/ui/data-table/data-table-cell.directive';
import { DataTableComponent } from '../../../../shared/ui/data-table/data-table.component';
import { DataTableAction, DataTableColumn } from '../../../../shared/ui/data-table/data-table.types';
import { LoaderComponent } from '../../../../shared/ui/loader/loader.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';


@Component({
    selector: 'app-statuses',
    standalone: true,
    imports: [
        CommonModule,
        ItemsToolbarComponent,
        AppModalComponent,
        ButtonComponent,
        DropdownComponent,
        FormsModule,
        InputComponent,
        ConfirmDialogComponent,
        IconComponent,
        DataTableComponent,
        DataTableCellDirective,
        LoaderComponent,
        ErrorStateComponent,
    ],
    templateUrl: './statuses.component.html',
    styleUrls: ['./statuses.component.scss']
})
export class StatusesComponent implements OnInit {
    private readonly statusService = inject(StatusService);
    private readonly destroyRef = inject(DestroyRef);

    viewMode: 'grid' | 'list' = 'grid';
    isCreateStatusModalOpen = false;
    isLoadingStatuses = false;
    isSavingStatus = false;
    loadingStatusesError = '';
    createStatusError = '';
    editingStatusId: string | null = null;
    deletingStatusId: string | null = null;
    statusPendingDelete: TaskStatus | null = null;

    readonly colorOptions: { name: string; color: string }[] = [
        { name: 'Blue', color: '#0021f3' },
        { name: 'Slate', color: '#64748b' },
        { name: 'Green', color: '#10b981' },
        { name: 'Red', color: '#ef4444' },
        { name: 'Amber', color: '#f59e0b' },
        { name: 'Purple', color: '#7c3aed' }
    ];

    createStatusForm: CreateStatusRequest = this.getEmptyCreateStatusForm();

    statuses: TaskStatus[] = [];

    readonly tableColumns: DataTableColumn[] = [
        { key: 'name', label: 'Name' },
        { key: 'description', label: 'Description' },
        { key: 'color', label: 'Color' },
        { key: 'id', label: 'ID' }
    ];

    readonly tableActions: DataTableAction<TaskStatus>[] = [
        {
            label: 'Edit',
            icon: 'edit',
            onClick: status => this.openEditStatusModal(status)
        },
        {
            label: 'Delete',
            icon: 'trash',
            variant: 'danger',
            disabled: status => this.deletingStatusId === status.id,
            onClick: status => this.openDeleteStatusDialog(status)
        }
    ];

    ngOnInit(): void {
        this.loadStatuses();
    }

    loadStatuses(): void {
        this.isLoadingStatuses = true;
        this.loadingStatusesError = '';

        this.statusService.getStatuses()
            .pipe(
                finalize(() => this.isLoadingStatuses = false),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: statuses => this.statuses = statuses,
                error: error => this.loadingStatusesError = error.message
            });
    }

    onChangeView(mode: 'grid' | 'list'): void {
        this.viewMode = mode;
    }

    openCreateStatusModal(): void {
        this.editingStatusId = null;
        this.createStatusForm = this.getEmptyCreateStatusForm();
        this.createStatusError = '';
        this.isCreateStatusModalOpen = true;
    }

    openEditStatusModal(status: TaskStatus): void {
        this.editingStatusId = status.id;
        this.createStatusForm = {
            name: status.name,
            description: status.description,
            color: status.color
        };
        this.createStatusError = '';
        this.isCreateStatusModalOpen = true;
    }

    closeCreateStatusModal(): void {
        this.isCreateStatusModalOpen = false;
        this.createStatusError = '';
        this.editingStatusId = null;
        this.createStatusForm = this.getEmptyCreateStatusForm();
    }

    saveStatus(): void {
        if (!this.isCreateStatusFormValid) {
            this.createStatusError = 'Please complete all required fields.';
            return;
        }

        this.isSavingStatus = true;
        this.createStatusError = '';

        if (this.editingStatusId) {
            this.statusService.updateStatus(this.editingStatusId, this.createStatusForm)
                .pipe(
                    finalize(() => this.isSavingStatus = false),
                    takeUntilDestroyed(this.destroyRef)
                )
                .subscribe({
                    next: updatedStatus => {
                        this.statuses = this.statuses.map(status =>
                            status.id === updatedStatus.id ? updatedStatus : status
                        );
                        this.closeCreateStatusModal();
                    },
                    error: error => this.createStatusError = error.message
                });

            return;
        }

        this.statusService.createStatus(this.createStatusForm)
            .pipe(
                finalize(() => this.isSavingStatus = false),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: createdStatus => {
                    this.statuses = [createdStatus, ...this.statuses];
                    this.closeCreateStatusModal();
                },
                error: error => this.createStatusError = error.message
            });
    }

    openDeleteStatusDialog(status: TaskStatus): void {
        this.statusPendingDelete = status;
    }

    closeDeleteStatusDialog(): void {
        if (this.deletingStatusId) {
            return;
        }

        this.statusPendingDelete = null;
    }

    confirmDeleteStatus(): void {
        if (!this.statusPendingDelete) {
            return;
        }

        const statusId = this.statusPendingDelete.id;
        this.deletingStatusId = statusId;
        this.loadingStatusesError = '';

        this.statusService.deleteStatus(statusId)
            .pipe(
                finalize(() => this.deletingStatusId = null),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: () => {
                    this.statuses = this.statuses.filter(item => item.id !== statusId);
                    this.statusPendingDelete = null;
                },
                error: error => this.loadingStatusesError = error.message
            });
    }

    selectColor(option: { name: string; color: string }): void {
        this.createStatusForm.color = option.color;
    }

    get selectedColorName(): string {
        return this.colorOptions.find(option =>
            option.color === this.createStatusForm.color
        )?.name || 'Select color';
    }

    get isCreateStatusFormValid(): boolean {
        return Boolean(
            this.createStatusForm.name.trim()
            && this.createStatusForm.description.trim()
            && this.createStatusForm.color.trim()
        );
    }

    get totalStatuses(): number {
        return this.statuses.length;
    }

    get activeStatuses(): number {
        return this.statuses.filter(status =>
            status.name !== 'Completed'
        ).length;
    }

    get uniqueColors(): number {
        return new Set(this.statuses.map(status => status.color)).size;
    }

    get modalTitle(): string {
        return this.editingStatusId ? 'Edit Status' : 'Create Status';
    }

    get modalActionLabel(): string {
        return this.editingStatusId ? 'Save Changes' : 'Create Status';
    }

    get deleteStatusMessage(): string {
        if (!this.statusPendingDelete) {
            return '';
        }

        return `This will permanently delete "${this.statusPendingDelete.name}". This action cannot be undone.`;
    }

    private getEmptyCreateStatusForm(): CreateStatusRequest {
        return {
            name: '',
            description: '',
            color: ''
        };
    }
}
