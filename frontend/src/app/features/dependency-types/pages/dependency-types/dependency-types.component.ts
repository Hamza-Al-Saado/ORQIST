import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { ItemsToolbarComponent } from '../../../../shared/components/items-toolbar/items-toolbar.component';
import { ButtonComponent } from '../../../../shared/ui/button/button.component';
import { ConfirmDialogComponent } from '../../../../shared/ui/confirm-dialog/confirm-dialog.component';
import { DataTableCellDirective } from '../../../../shared/ui/data-table/data-table-cell.directive';
import { DataTableComponent } from '../../../../shared/ui/data-table/data-table.component';
import { DataTableAction, DataTableColumn } from '../../../../shared/ui/data-table/data-table.types';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { InputComponent } from '../../../../shared/ui/input/input.component';
import { LoaderComponent } from '../../../../shared/ui/loader/loader.component';
import { AppModalComponent } from '../../../../shared/ui/modal/modal.component';
import { CreateDependencyTypeRequest, DependencyType } from '../../models/dependency-type.model';
import { DependencyTypeService } from '../../services/dependency-type.service';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';

@Component({
    selector: 'app-dependency-types',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ItemsToolbarComponent,
        AppModalComponent,
        ButtonComponent,
        ConfirmDialogComponent,
        DataTableComponent,
        DataTableCellDirective,
        DropdownComponent,
        IconComponent,
        InputComponent,
        LoaderComponent,
        ErrorStateComponent
    ],
    templateUrl: './dependency-types.component.html',
    styleUrls: ['./dependency-types.component.scss']
})
export class DependencyTypesComponent implements OnInit {
    private readonly dependencyTypeService = inject(DependencyTypeService);
    private readonly destroyRef = inject(DestroyRef);

    viewMode: 'grid' | 'list' = 'grid';
    isDependencyTypeModalOpen = false;
    isLoadingDependencyTypes = false;
    isSavingDependencyType = false;
    loadingDependencyTypesError = '';
    dependencyTypeFormError = '';
    editingDependencyTypeId: string | null = null;
    deletingDependencyTypeId: string | null = null;
    dependencyTypePendingDelete: DependencyType | null = null;

    dependencyTypeForm: CreateDependencyTypeRequest = this.getEmptyDependencyTypeForm();
    dependencyTypes: DependencyType[] = [];

    readonly tableColumns: DataTableColumn[] = [
        { key: 'name', label: 'Name' },
        { key: 'description', label: 'Description' },
        { key: 'id', label: 'ID' }
    ];

    readonly tableActions: DataTableAction<DependencyType>[] = [
        {
            label: 'Edit',
            icon: 'edit',
            onClick: dependencyType => this.openEditDependencyTypeModal(dependencyType)
        },
        {
            label: 'Delete',
            icon: 'trash',
            variant: 'danger',
            disabled: dependencyType => this.deletingDependencyTypeId === dependencyType.id,
            onClick: dependencyType => this.openDeleteDependencyTypeDialog(dependencyType)
        }
    ];

    ngOnInit(): void {
        this.loadDependencyTypes();
    }

    loadDependencyTypes(): void {
        this.isLoadingDependencyTypes = true;
        this.loadingDependencyTypesError = '';

        this.dependencyTypeService.getDependencyTypes()
            .pipe(
                finalize(() => this.isLoadingDependencyTypes = false),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: dependencyTypes => this.dependencyTypes = dependencyTypes,
                error: error => this.loadingDependencyTypesError = error.message
            });
    }

    onChangeView(mode: 'grid' | 'list'): void {
        this.viewMode = mode;
    }

    openCreateDependencyTypeModal(): void {
        this.editingDependencyTypeId = null;
        this.dependencyTypeForm = this.getEmptyDependencyTypeForm();
        this.dependencyTypeFormError = '';
        this.isDependencyTypeModalOpen = true;
    }

    openEditDependencyTypeModal(dependencyType: DependencyType): void {
        this.editingDependencyTypeId = dependencyType.id;
        this.dependencyTypeForm = {
            name: dependencyType.name,
            description: dependencyType.description
        };
        this.dependencyTypeFormError = '';
        this.isDependencyTypeModalOpen = true;
    }

    closeDependencyTypeModal(): void {
        this.isDependencyTypeModalOpen = false;
        this.dependencyTypeFormError = '';
        this.editingDependencyTypeId = null;
        this.dependencyTypeForm = this.getEmptyDependencyTypeForm();
    }

    saveDependencyType(): void {
        if (!this.isDependencyTypeFormValid) {
            this.dependencyTypeFormError = 'Please complete all required fields.';
            return;
        }

        this.isSavingDependencyType = true;
        this.dependencyTypeFormError = '';

        if (this.editingDependencyTypeId) {
            this.dependencyTypeService.updateDependencyType(this.editingDependencyTypeId, this.dependencyTypeForm)
                .pipe(
                    finalize(() => this.isSavingDependencyType = false),
                    takeUntilDestroyed(this.destroyRef)
                )
                .subscribe({
                    next: updatedDependencyType => {
                        this.dependencyTypes = this.dependencyTypes.map(dependencyType =>
                            dependencyType.id === updatedDependencyType.id ? updatedDependencyType : dependencyType
                        );
                        this.closeDependencyTypeModal();
                    },
                    error: error => this.dependencyTypeFormError = error.message
                });

            return;
        }

        this.dependencyTypeService.createDependencyType(this.dependencyTypeForm)
            .pipe(
                finalize(() => this.isSavingDependencyType = false),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: createdDependencyType => {
                    this.dependencyTypes = [createdDependencyType, ...this.dependencyTypes];
                    this.closeDependencyTypeModal();
                },
                error: error => this.dependencyTypeFormError = error.message
            });
    }

    openDeleteDependencyTypeDialog(dependencyType: DependencyType): void {
        this.dependencyTypePendingDelete = dependencyType;
    }

    closeDeleteDependencyTypeDialog(): void {
        if (this.deletingDependencyTypeId) {
            return;
        }

        this.dependencyTypePendingDelete = null;
    }

    confirmDeleteDependencyType(): void {
        if (!this.dependencyTypePendingDelete) {
            return;
        }

        const dependencyTypeId = this.dependencyTypePendingDelete.id;
        this.deletingDependencyTypeId = dependencyTypeId;
        this.loadingDependencyTypesError = '';

        this.dependencyTypeService.deleteDependencyType(dependencyTypeId)
            .pipe(
                finalize(() => this.deletingDependencyTypeId = null),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: () => {
                    this.dependencyTypes = this.dependencyTypes.filter(item => item.id !== dependencyTypeId);
                    this.dependencyTypePendingDelete = null;
                },
                error: error => this.loadingDependencyTypesError = error.message
            });
    }

    get isDependencyTypeFormValid(): boolean {
        return Boolean(
            this.dependencyTypeForm.name.trim()
            && this.dependencyTypeForm.description.trim()
        );
    }

    get totalDependencyTypes(): number {
        return this.dependencyTypes.length;
    }

    get describedDependencyTypes(): number {
        return this.dependencyTypes.filter(item => item.description.trim()).length;
    }

    get modalTitle(): string {
        return this.editingDependencyTypeId ? 'Edit Dependency Type' : 'Create Dependency Type';
    }

    get modalActionLabel(): string {
        return this.editingDependencyTypeId ? 'Save Changes' : 'Create Dependency Type';
    }

    get deleteDependencyTypeMessage(): string {
        if (!this.dependencyTypePendingDelete) {
            return '';
        }

        return `This will permanently delete "${this.dependencyTypePendingDelete.name}". This action cannot be undone.`;
    }

    private getEmptyDependencyTypeForm(): CreateDependencyTypeRequest {
        return {
            name: '',
            description: ''
        };
    }
}
