import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';

import { WorkItemCardComponent } from '../../../../shared/components/work-item-card/work-item-card.component';
import { ItemsToolbarComponent } from '../../../../shared/components/items-toolbar/items-toolbar.component';
import { LookupItem } from '../../../../shared/models/lookup.model';
import { LookupService } from '../../../../shared/services/lookup.service';
import { DataTableCellDirective } from '../../../../shared/ui/data-table/data-table-cell.directive';
import { DataTableComponent } from '../../../../shared/ui/data-table/data-table.component';
import { DataTableAction, DataTableColumn } from '../../../../shared/ui/data-table/data-table.types';
import { AppModalComponent } from '../../../../shared/ui/modal/modal.component';
import { ButtonComponent } from '../../../../shared/ui/button/button.component';
import { ConfirmDialogComponent } from '../../../../shared/ui/confirm-dialog/confirm-dialog.component';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { ClickOutsideDirective } from '../../../../shared/directives/click-outside.directive';
import { ListSkeletonComponent } from '../../../../shared/components/list-skeleton/list-skeleton.component';
import { Initiative } from '../../models/initiatives.model';
import { InitiativeService } from '../../services/initiative.service';
import {
    buildInitiativeFormData,
    createEmptyInitiativeFormValue,
    getInitiativeImageFileUrl,
    getLookupKey,
    getLookupValue,
    mapInitiativeToFormValue
} from '../../functions/initiative-form.functions';

type InitiativeFormControls = {
    name: FormControl<string>;
    description: FormControl<string>;
    startDate: FormControl<string>;
    endDate: FormControl<string>;
    progress: FormControl<number | null>;
    isAISuggested: FormControl<boolean>;
    statusId: FormControl<string>;
    assignedToId: FormControl<string>;
    color: FormControl<string>;
    icon: FormControl<string>;
    image: FormControl<File | null>;
};

@Component({
    selector: 'app-initiatives',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        ItemsToolbarComponent,
        WorkItemCardComponent,
        DataTableComponent,
        DataTableCellDirective,
        AppModalComponent,
        ButtonComponent,
        ConfirmDialogComponent,
        DropdownComponent,
        IconComponent,
        EmptyStateComponent,
        ErrorStateComponent
        ,ClickOutsideDirective,
        RouterLink
        ,ListSkeletonComponent
    ],
    templateUrl: './initiatives.component.html',
    styleUrls: ['./initiatives.component.scss']
})
export class InitiativesComponent implements OnInit {
    private readonly initiativeService = inject(InitiativeService);
    private readonly lookupService = inject(LookupService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    readonly auth = inject(AuthService);

    viewMode: 'grid' | 'list' = 'grid';
    isLoadingInitiatives = false;
    isSavingInitiative = false;
    isLoadingInitiativeLookups = false;
    loadingInitiativesError = '';
    initiativeFormError = '';
    imageValidationError = '';
    selectedImagePreviewUrl = '';
    currentInitiativeImageUrl = '';
    isInitiativeModalOpen = false;
    editingInitiativeId: string | null = null;
    deletingInitiativeId: string | null = null;
    initiativePendingDelete: Initiative | null = null;
    selectedInitiative: Initiative | null = null;
    initiativeSearch = '';
    assignedToFilter = '';
    statusFilter = '';
    showAdvancedFilters = false;
    pageNumber = 1;
    readonly pageSize = 12;
    totalCount = 0;
    totalPages = 0;

    initiatives: Initiative[] = [];
    readonly initiativeForm = new FormGroup<InitiativeFormControls>({
        name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        description: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        startDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        endDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        progress: new FormControl<number | null>(null, [
            Validators.required,
            Validators.min(0),
            Validators.max(100)
        ]),
        isAISuggested: new FormControl(false, { nonNullable: true }),
        statusId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        assignedToId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        color: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        icon: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        image: new FormControl<File | null>(null)
    });
    statuses: LookupItem[] = [];
    users: LookupItem[] = [];
    initiativeColors: LookupItem[] = [];
    initiativeIcons: LookupItem[] = [];
    private readonly maxImageSizeBytes = 5 * 1024 * 1024;
    private lastListRequestKey = '';

    readonly tableColumns: DataTableColumn[] = [
        { key: 'name', label: 'Name' },
        { key: 'description', label: 'Description', cellClass: 'description' },
        { key: 'progress', label: 'Progress' },
        { key: 'startDate', label: 'Start Date' },
        { key: 'endDate', label: 'End Date' }
    ];

    readonly initiativeActions: DataTableAction<Initiative>[] = [
        {
            label: 'Generate tasks with ORQIST',
            icon: 'sparkles',
            onClick: initiative => this.openOrqaiForTasks(initiative)
        },
        {
            label: 'Analyze risks with ORQIST',
            icon: 'shield-exclamation',
            onClick: initiative => this.openOrqaiForRisks(initiative)
        },
        {
            label: 'Edit',
            icon: 'edit',
            onClick: initiative => this.openEditInitiativeModal(initiative)
        },
        {
            label: 'Delete',
            icon: 'trash',
            variant: 'danger',
            disabled: initiative => this.deletingInitiativeId === initiative.id,
            onClick: initiative => this.openDeleteInitiativeDialog(initiative)
        }
    ];

    generateInitiativeWithOrqai(): void {
        this.router.navigate(['/ai'], { queryParams: { tab: 'initiative' } });
    }

    selectInitiative(initiative: Initiative): void {
        this.selectedInitiative = this.selectedInitiative?.id === initiative.id ? null : initiative;
    }

    clearInitiativeSelection(): void {
        this.selectedInitiative = null;
    }

    openOrqaiForTasks(initiative: Initiative): void {
        this.router.navigate(['/ai'], { queryParams: { tab: 'tasks', initiativeId: initiative.id } });
    }

    openOrqaiForRisks(initiative: Initiative): void {
        this.router.navigate(['/ai'], { queryParams: { tab: 'analysis', initiativeId: initiative.id, analysis: 'risks' } });
    }

    ngOnInit(): void {
        this.loadInitiativeLookups();
        this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
            this.viewMode = params.get('view') === 'list' ? 'list' : 'grid';
            this.initiativeSearch = params.get('q') ?? '';
            this.assignedToFilter = params.get('user') ?? '';
            this.statusFilter = params.get('status') ?? '';
            this.pageNumber = this.readPage(params.get('page'));
            const filtersState = params.get('filters');
            this.showAdvancedFilters = filtersState === 'open' || (filtersState !== 'closed' && this.hasActiveFilters);
            this.selectedInitiative = null;
            const requestKey = [this.initiativeSearch, this.assignedToFilter, this.statusFilter, this.pageNumber].join('|');
            if (requestKey !== this.lastListRequestKey) {
                this.lastListRequestKey = requestKey;
                this.loadInitiatives();
            }
        });
    }

    loadInitiatives(): void {
        this.isLoadingInitiatives = true;
        this.loadingInitiativesError = '';

        this.initiativeService.getInitiativesPage({
            assignedToId: this.assignedToFilter || undefined,
            statusId: this.statusFilter || undefined,
            search: this.initiativeSearch || undefined
        }, this.pageNumber, this.pageSize)
            .pipe(
                finalize(() => this.isLoadingInitiatives = false),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: page => {
                    this.initiatives = page.items;
                    this.pageNumber = page.pageNumber;
                    this.totalCount = page.totalCount;
                    this.totalPages = page.totalPages;
                },
                error: error => this.loadingInitiativesError = error.message
            });
    }

    loadInitiativeLookups(): void {
        this.isLoadingInitiativeLookups = true;

        forkJoin({
            statuses: this.lookupService.getStatuses(),
            users: this.lookupService.getUsers(),
            initiativeStyleOptions: this.lookupService.getInitiativeStyleOptions()
        })
            .pipe(
                finalize(() => this.isLoadingInitiativeLookups = false),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: lookups => {
                    this.statuses = lookups.statuses;
                    this.users = lookups.users;
                    this.initiativeColors = lookups.initiativeStyleOptions.colors;
                    this.initiativeIcons = lookups.initiativeStyleOptions.icons;
                },
                error: error => this.initiativeFormError = error.message
            });
    }

    onChangeView(mode: 'grid' | 'list'): void {
        this.viewMode = mode;
        this.updateUrl();
    }

    toggleFilters(): void {
        this.showAdvancedFilters = !this.showAdvancedFilters;
        this.updateUrl(true);
    }

    setFilter(filter: 'assignedTo' | 'status', value: string): void {
        if (filter === 'assignedTo') this.assignedToFilter = value;
        if (filter === 'status') this.statusFilter = value;
        this.pageNumber = 1;
        this.selectedInitiative = null;
        this.updateUrl();
    }

    clearFilters(): void {
        this.assignedToFilter = '';
        this.statusFilter = '';
        this.pageNumber = 1;
        this.selectedInitiative = null;
        this.updateUrl();
    }

    get hasActiveFilters(): boolean {
        return !!(this.assignedToFilter || this.statusFilter);
    }

    get pageNumbers(): number[] {
        const start = Math.max(1, Math.min(this.pageNumber - 2, this.totalPages - 4));
        return Array.from({ length: Math.min(5, this.totalPages) }, (_, index) => start + index);
    }

    get pageEnd(): number { return Math.min(this.pageNumber * this.pageSize, this.totalCount); }

    goToPage(page: number): void {
        if (page < 1 || page > this.totalPages || page === this.pageNumber) return;
        this.pageNumber = page;
        this.selectedInitiative = null;
        this.updateUrl();
    }

    filterLabel(items: LookupItem[], id: string, fallback: string): string {
        return items.find(item => item.id === id)?.name || fallback;
    }

    onInitiativeSearch(value: string): void {
        this.initiativeSearch = value.trim();
        this.pageNumber = 1;
        this.selectedInitiative = null;
        this.updateUrl(true);
    }

    get filteredInitiatives(): Initiative[] {
        return this.initiatives;
    }

    private updateUrl(replaceUrl = false): void {
        void this.router.navigate([], {
            relativeTo: this.route,
            queryParamsHandling: 'merge',
            replaceUrl,
            queryParams: {
                q: this.initiativeSearch || null,
                user: this.assignedToFilter || null,
                status: this.statusFilter || null,
                page: this.pageNumber > 1 ? this.pageNumber : null,
                view: this.viewMode !== 'grid' ? this.viewMode : null,
                filters: this.showAdvancedFilters ? 'open' : (this.hasActiveFilters ? 'closed' : null)
            }
        });
    }

    private readPage(value: string | null): number {
        const page = Number(value);
        return Number.isInteger(page) && page > 0 ? page : 1;
    }

    openCreateInitiativeModal(): void {
        this.editingInitiativeId = null;
        this.resetInitiativeForm();
        this.initiativeFormError = '';
        this.clearImageSelection();
        this.currentInitiativeImageUrl = '';
        this.isInitiativeModalOpen = true;
    }

    openEditInitiativeModal(initiative: Initiative): void {
        this.editingInitiativeId = initiative.id;
        this.resetInitiativeForm(mapInitiativeToFormValue(initiative));
        this.initiativeFormError = '';
        this.clearImageSelection();
        this.currentInitiativeImageUrl = initiative.imageId ? getInitiativeImageFileUrl(initiative.imageId) : '';
        this.isInitiativeModalOpen = true;
    }

    closeInitiativeModal(force = false): void {
        if (this.isSavingInitiative && !force) {
            return;
        }

        this.isInitiativeModalOpen = false;
        this.editingInitiativeId = null;
        this.initiativeFormError = '';
        this.resetInitiativeForm();
        this.clearImageSelection();
        this.currentInitiativeImageUrl = '';
    }

    saveInitiative(): void {
        if (!this.isInitiativeFormValid) {
            this.initiativeForm.markAllAsTouched();
            this.initiativeFormError = 'Please complete all required fields.';
            return;
        }

        if (this.imageValidationError) {
            this.initiativeFormError = this.imageValidationError;
            return;
        }

        this.isSavingInitiative = true;
        this.initiativeFormError = '';
        const payload = buildInitiativeFormData(this.initiativeForm.getRawValue());

        if (this.editingInitiativeId) {
            this.initiativeService.updateInitiative(this.editingInitiativeId, payload)
                .pipe(
                    finalize(() => this.isSavingInitiative = false),
                    takeUntilDestroyed(this.destroyRef)
                )
                .subscribe({
                    next: updatedInitiative => {
                        this.initiatives = this.initiatives.map(initiative =>
                            initiative.id === updatedInitiative.id ? updatedInitiative : initiative
                        );
                        if (this.selectedInitiative?.id === updatedInitiative.id) this.selectedInitiative = updatedInitiative;
                        this.closeInitiativeModal(true);
                    },
                    error: error => this.initiativeFormError = error.message
                });

            return;
        }

        this.initiativeService.createInitiative(payload)
            .pipe(
                finalize(() => this.isSavingInitiative = false),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: createdInitiative => {
                    this.initiatives = [createdInitiative, ...this.initiatives];
                    this.closeInitiativeModal(true);
                },
                error: error => this.initiativeFormError = error.message
            });
    }

    openDeleteInitiativeDialog(initiative: Initiative): void {
        this.initiativePendingDelete = initiative;
    }

    closeDeleteInitiativeDialog(): void {
        if (this.deletingInitiativeId) {
            return;
        }

        this.initiativePendingDelete = null;
    }

    confirmDeleteInitiative(): void {
        if (!this.initiativePendingDelete) {
            return;
        }

        const initiativeId = this.initiativePendingDelete.id;
        this.deletingInitiativeId = initiativeId;
        this.loadingInitiativesError = '';

        this.initiativeService.deleteInitiative(initiativeId)
            .pipe(
                finalize(() => this.deletingInitiativeId = null),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: () => {
                    this.initiatives = this.initiatives.filter(initiative => initiative.id !== initiativeId);
                    if (this.selectedInitiative?.id === initiativeId) this.selectedInitiative = null;
                    this.initiativePendingDelete = null;
                },
                error: error => this.loadingInitiativesError = error.message
            });
    }

    get totalInitiatives(): number {
        return this.initiatives.length;
    }

    get activeInitiatives(): number {
        return this.initiatives.filter(initiative =>
            initiative.progress > 0 && initiative.progress < 100
        ).length;
    }

    get averageProgress(): number {
        if (this.initiatives.length === 0) {
            return 0;
        }

        const totalProgress = this.initiatives.reduce(
            (total, initiative) => total + initiative.progress,
            0
        );

        return Math.round(totalProgress / this.initiatives.length);
    }

    get modalTitle(): string {
        return this.editingInitiativeId ? 'Edit Initiative' : 'Create Initiative';
    }

    get modalActionLabel(): string {
        return this.editingInitiativeId ? 'Save Changes' : 'Create Initiative';
    }

    get deleteInitiativeMessage(): string {
        if (!this.initiativePendingDelete) {
            return '';
        }

        return `This will permanently delete "${this.initiativePendingDelete.name}". This action cannot be undone.`;
    }

    get isInitiativeFormValid(): boolean {
        return this.initiativeForm.valid;
    }

    selectStatus(statusId: string): void {
        this.initiativeForm.controls.statusId.setValue(statusId);
    }

    selectAssignedTo(userId: string): void {
        this.initiativeForm.controls.assignedToId.setValue(userId);
    }

    selectInitiativeColor(color: string): void {
        this.initiativeForm.controls.color.setValue(color);
    }

    selectInitiativeIcon(icon: string): void {
        this.initiativeForm.controls.icon.setValue(icon);
    }

    onImageSelected(event: Event): void {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0] ?? null;

        this.clearImageSelection();

        if (!file) {
            return;
        }

        if (!file.type.startsWith('image/')) {
            this.imageValidationError = 'Please choose a valid image file.';
            input.value = '';
            return;
        }

        if (file.size > this.maxImageSizeBytes) {
            this.imageValidationError = 'Image size must be 5 MB or less.';
            input.value = '';
            return;
        }

        this.initiativeForm.controls.image.setValue(file);
        this.selectedImagePreviewUrl = URL.createObjectURL(file);
    }

    getStatusName(statusId: string): string {
        return this.statuses.find(status => status.id === statusId)?.name || 'Select status';
    }

    getCardStatusName(statusId: string): string {
        return this.statuses.find(status => status.id === statusId)?.name || '';
    }

    getUserName(userId: string): string {
        return this.users.find(user => user.id === userId)?.name || 'Select user';
    }

    getCardUserName(userId: string): string {
        return this.users.find(user => user.id === userId)?.name || '';
    }

    get selectedColorLabel(): string {
        return getLookupValue(this.initiativeColors, this.initiativeForm.controls.color.value, 'Select color');
    }

    get selectedIconLabel(): string {
        return getLookupValue(this.initiativeIcons, this.initiativeForm.controls.icon.value, 'Select icon');
    }

    get imagePreviewUrl(): string {
        return this.selectedImagePreviewUrl || this.currentInitiativeImageUrl;
    }

    get imagePreviewAlt(): string {
        return this.selectedImagePreviewUrl ? 'Selected initiative image preview' : 'Current initiative image';
    }

    getLookupKey(item: LookupItem): string {
        return getLookupKey(item);
    }

    isInitiativeColorSelected(...colors: string[]): boolean {
        return colors.includes(this.initiativeForm.controls.color.value);
    }

    isInitiativeIconSelected(icon: string): boolean {
        return this.initiativeForm.controls.icon.value === icon;
    }

    private clearImageSelection(): void {
        if (this.selectedImagePreviewUrl) {
            URL.revokeObjectURL(this.selectedImagePreviewUrl);
        }

        this.selectedImagePreviewUrl = '';
        this.imageValidationError = '';
        this.initiativeForm.controls.image.setValue(null);
    }

    private resetInitiativeForm(value = createEmptyInitiativeFormValue()): void {
        this.initiativeForm.reset(value);
    }
}
