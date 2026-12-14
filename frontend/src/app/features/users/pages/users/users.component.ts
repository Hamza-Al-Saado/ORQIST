import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ItemsToolbarComponent } from '../../../../shared/components/items-toolbar/items-toolbar.component';
import { ButtonComponent } from "../../../../shared/ui/button/button.component";
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { InputComponent } from '../../../../shared/ui/input/input.component';
import { AppModalComponent } from '../../../../shared/ui/modal/modal.component';
import { AppUser, CreateUserRequest, UpdateUserRequest } from '../../models/user.model';
import { UserService } from '../../services/user.service';
import { ConfirmDialogComponent } from '../../../../shared/ui/confirm-dialog/confirm-dialog.component';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { DataTableCellDirective } from '../../../../shared/ui/data-table/data-table-cell.directive';
import { DataTableComponent } from '../../../../shared/ui/data-table/data-table.component';
import { DataTableAction, DataTableColumn } from '../../../../shared/ui/data-table/data-table.types';
import { LoaderComponent } from '../../../../shared/ui/loader/loader.component';
import { LookupItem } from '../../../../shared/models/lookup.model';
import { LookupService } from '../../../../shared/services/lookup.service';
import { ApiImageUrlPipe } from '../../../../shared/pipes/api-image-url.pipe';
import { environment } from '../../../../../environments/environments';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';

@Component({
    selector: 'app-users',
    imports: [
        CommonModule,
        ItemsToolbarComponent,
        AppModalComponent,
        ButtonComponent,
        InputComponent,
        FormsModule,
        DropdownComponent,
        ConfirmDialogComponent,
        IconComponent,
        DataTableComponent,
        DataTableCellDirective,
        LoaderComponent,
        ApiImageUrlPipe,
        EmptyStateComponent,
        ErrorStateComponent
    ],
    templateUrl: './users.component.html',
    styleUrls: ['./users.component.scss']
})
export class UsersComponent implements OnInit {
    private readonly userService = inject(UserService);
    private readonly lookupService = inject(LookupService);
    private readonly destroyRef = inject(DestroyRef);

    viewMode: 'grid' | 'list' = 'grid';
    isCreateUserModalOpen = false;
    isLoadingUsers = false;
    isLoadingUserLookups = false;
    isSavingUser = false;
    loadingUsersError = '';
    createUserError = '';
    editingUserId: string | null = null;
    deletingUserId: string | null = null;
    userPendingDelete: AppUser | null = null;
    selectedImagePreviewUrl = '';
    currentUserImageUrl = '';
    selectedImageName = '';
    imageUploadError = '';
    isImageDragActive = false;

    readonly defaultRoleId = '';

    createUserForm: CreateUserRequest = this.getEmptyCreateUserForm();

    users: AppUser[] = [];
    roles: LookupItem[] = [];

    readonly tableColumns: DataTableColumn[] = [
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'phoneNumber', label: 'Phone' },
        { key: 'roleName', label: 'Role Name' },
        { key: 'roleId', label: 'Role ID' }
    ];

    readonly tableActions: DataTableAction<AppUser>[] = [
        {
            label: 'Edit',
            icon: 'edit',
            onClick: user => this.openEditUserModal(user)
        },
        {
            label: 'Delete',
            icon: 'trash',
            variant: 'danger',
            disabled: user => this.deletingUserId === user.id,
            onClick: user => this.openDeleteUserDialog(user)
        }
    ];

    ngOnInit(): void {
        this.loadUsers();
        this.loadUserLookups();
    }

    loadUsers(): void {
        this.isLoadingUsers = true;
        this.loadingUsersError = '';

        this.userService.getUsers()
            .pipe(
                finalize(() => this.isLoadingUsers = false),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: users => this.users = users,
                error: error => this.loadingUsersError = error.message
            });
    }

    loadUserLookups(): void {
        this.isLoadingUserLookups = true;

        this.lookupService.getRoles()
            .pipe(
                finalize(() => this.isLoadingUserLookups = false),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: roles => this.roles = roles,
                error: error => this.createUserError = error.message
            });
    }

    onChangeView(mode: 'grid' | 'list'): void {
        this.viewMode = mode;
    }

    openCreateUserModal(): void {
        this.editingUserId = null;
        this.createUserForm = this.getEmptyCreateUserForm();
        this.clearImagePreview();
        this.currentUserImageUrl = '';
        this.selectedImageName = '';
        this.imageUploadError = '';
        this.createUserError = '';
        this.isCreateUserModalOpen = true;
    }

    openEditUserModal(user: AppUser): void {
        this.editingUserId = user.id;
        this.createUserForm = {
            name: user.name,
            email: user.email,
            password: '',
            confirmPassword: '',
            phoneNumber: user.phoneNumber,
            roleId: user.roleId,
            canAccessAi: user.canAccessAi,
            imageId: user.imageId ?? null
        };
        this.clearImagePreview();
        this.currentUserImageUrl = this.getUserImageUrl(user);
        this.selectedImageName = user.imageId ? `Current image (${user.imageId})` : '';
        this.imageUploadError = '';
        this.createUserError = '';
        this.isCreateUserModalOpen = true;
    }

    closeCreateUserModal(force = false): void {
        if (this.isSavingUser && !force) {
            return;
        }

        this.isCreateUserModalOpen = false;
        this.createUserError = '';
        this.editingUserId = null;
        this.createUserForm = this.getEmptyCreateUserForm();
        this.clearImagePreview();
        this.currentUserImageUrl = '';
        this.selectedImageName = '';
        this.imageUploadError = '';
    }

    saveUser(): void {
        if (!this.isUserFormValid) {
            this.createUserError = 'Please complete all required fields.';
            return;
        }

        if (!this.editingUserId && this.createUserForm.password !== this.createUserForm.confirmPassword) {
            this.createUserError = 'Password and confirmation do not match.';
            return;
        }

        this.isSavingUser = true;
        this.createUserError = '';

        if (this.editingUserId) {
            this.userService.updateUser(this.editingUserId, this.getUpdateUserPayload())
                .pipe(
                    finalize(() => this.isSavingUser = false),
                    takeUntilDestroyed(this.destroyRef)
                )
                .subscribe({
                    next: updatedUser => {
                        this.users = this.users.map(user =>
                            user.id === updatedUser.id ? updatedUser : user
                        );
                        this.closeCreateUserModal(true);
                    },
                    error: error => this.createUserError = error.message
                });

            return;
        }

        this.userService.createUser(this.createUserForm)
            .pipe(
                finalize(() => this.isSavingUser = false),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: createdUser => {
                    this.users = [createdUser, ...this.users];
                    this.closeCreateUserModal(true);
                },
                error: error => this.createUserError = error.message
            });
    }

    openDeleteUserDialog(user: AppUser): void {
        this.userPendingDelete = user;
    }

    closeDeleteUserDialog(): void {
        if (this.deletingUserId) {
            return;
        }

        this.userPendingDelete = null;
    }

    confirmDeleteUser(): void {
        if (!this.userPendingDelete) {
            return;
        }

        const userId = this.userPendingDelete.id;
        this.deletingUserId = userId;
        this.loadingUsersError = '';

        this.userService.deleteUser(userId)
            .pipe(
                finalize(() => this.deletingUserId = null),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: () => {
                    this.users = this.users.filter(user => user.id !== userId);
                    this.userPendingDelete = null;
                },
                error: error => this.loadingUsersError = error.message
            });
    }

    get isUserFormValid(): boolean {
        const baseFieldsValid = Boolean(
            this.createUserForm.name.trim()
            && this.createUserForm.email.trim()
            && this.createUserForm.phoneNumber.trim()
            && this.createUserForm.roleId.trim()
        );

        if (this.editingUserId) {
            return Boolean(this.createUserForm.name.trim());
        }

        return Boolean(
            baseFieldsValid
            && this.createUserForm.password
            && this.createUserForm.confirmPassword
        );
    }

    get totalUsers(): number {
        return this.users.length;
    }

    get uniqueEmails(): number {
        return new Set(this.users.map(user => user.email)).size;
    }

    get assignedRoles(): number {
        return this.users.filter(user => user.roleId).length;
    }

    get selectedRoleName(): string {
        return this.roles.find(role =>
            role.id === this.createUserForm.roleId
        )?.name || 'Select role';
    }

    get modalTitle(): string {
        return this.editingUserId ? 'Edit User' : 'Create User';
    }

    get modalActionLabel(): string {
        return this.editingUserId ? 'Save Changes' : 'Create User';
    }

    get deleteUserMessage(): string {
        if (!this.userPendingDelete) {
            return '';
        }

        return `This will permanently delete "${this.userPendingDelete.name}". This action cannot be undone.`;
    }

    selectRole(role: LookupItem): void {
        this.createUserForm.roleId = role.id;
    }

    onImageSelected(event: Event): void {
        const input = event.target as HTMLInputElement;
        const image = input.files?.[0];

        if (image) this.setSelectedImage(image);
        input.value = '';
    }

    onImageDragOver(event: DragEvent): void {
        event.preventDefault();
        this.isImageDragActive = true;
    }

    onImageDragLeave(event: DragEvent): void {
        event.preventDefault();
        this.isImageDragActive = false;
    }

    onImageDropped(event: DragEvent): void {
        event.preventDefault();
        this.isImageDragActive = false;
        const image = event.dataTransfer?.files?.[0];
        if (image) this.setSelectedImage(image);
    }

    removeSelectedImage(event?: Event): void {
        event?.preventDefault();
        event?.stopPropagation();
        this.clearImagePreview();
        this.createUserForm.image = undefined;
        this.selectedImageName = this.getCurrentImageName();
        this.imageUploadError = '';
    }

    private setSelectedImage(image: File): void {
        this.imageUploadError = '';
        if (!image.type.startsWith('image/')) {
            this.imageUploadError = 'Please select a valid image file.';
            return;
        }
        if (image.size > 10 * 1024 * 1024) {
            this.imageUploadError = 'The image must be smaller than 10 MB.';
            return;
        }

        this.clearImagePreview();
        this.createUserForm.image = image;
        this.createUserForm.imageId = null;
        this.selectedImagePreviewUrl = URL.createObjectURL(image);
        this.selectedImageName = image.name;
    }

    get userImagePreviewUrl(): string {
        return this.selectedImagePreviewUrl || this.currentUserImageUrl;
    }

    getUserImageUrl(user: AppUser): string {
        const imageId = user.imageId?.toLowerCase();
        const hasImage = !!imageId && imageId !== '00000000-0000-0000-0000-000000000000';
        return user.imageUrl || (hasImage
            ? `${environment.apiUrl}/Images/${user.imageId}/thumbnail`
            : '');
    }

    private getEmptyCreateUserForm(): CreateUserRequest {
        return {
            name: '',
            email: '',
            password: '',
            confirmPassword: '',
            phoneNumber: '',
            roleId: this.defaultRoleId,
            canAccessAi: false,
            imageId: null
        };
    }

    private getUpdateUserPayload(): UpdateUserRequest {
        return {
            name: this.createUserForm.name,
            canAccessAi: this.createUserForm.canAccessAi,
            image: this.createUserForm.image
        };
    }

    private clearImagePreview(): void {
        if (this.selectedImagePreviewUrl) {
            URL.revokeObjectURL(this.selectedImagePreviewUrl);
        }

        this.selectedImagePreviewUrl = '';
    }

    private getCurrentImageName(): string {
        return this.createUserForm.imageId
            ? `Current image (${this.createUserForm.imageId})`
            : '';
    }
}
