import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { LookupItem } from '../../../../shared/models/lookup.model';
import { ButtonComponent } from '../../../../shared/ui/button/button.component';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { AppModalComponent } from '../../../../shared/ui/modal/modal.component';
import { TaskFormControls } from '../../models/task-form.types';
import { Task } from '../../models/task.model';
import { CreateTaskDependencyRequest, TaskDependency } from '../../models/task-dependency.model';
import { TaskActivity } from '../../../../core/models/notification.model';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';

@Component({
    selector: 'app-task-form-modal',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        AppModalComponent,
        ButtonComponent,
        DropdownComponent,
        IconComponent
    ],
    templateUrl: './task-form-modal.component.html',
    styleUrls: ['./task-form-modal.component.scss']
})
export class TaskFormModalComponent {
    @Input({ required: true }) taskForm!: FormGroup<TaskFormControls>;
    @Input() isOpen = false;
    @Input() title = '';
    @Input() actionLabel = 'Save';
    @Input() formError = '';
    @Input() imagePreviewUrl = '';
    @Input() imagePreviewAlt = 'Task image preview';
    @Input() imageValidationError = '';
    @Input() isSaving = false;
    @Input() isLoadingLookups = false;
    @Input() statuses: LookupItem[] = [];
    @Input() initiatives: LookupItem[] = [];
    @Input() users: LookupItem[] = [];
    @Input() tasks: Task[] = [];
    @Input() dependencies: TaskDependency[] = [];
    @Input() dependencyTypes: LookupItem[] = [];
    @Input() currentTaskId: string | null = null;
    @Input() canManageDependencies = false;
    @Input() dependencyError = '';
    @Input() dependencyBusy = false;
    @Input() activity: TaskActivity[] = [];
    @Input() activityLoading = false;

    @Output() closed = new EventEmitter<void>();
    @Output() saved = new EventEmitter<void>();
    @Output() imageSelected = new EventEmitter<Event>();
    @Output() dependencyAdded = new EventEmitter<CreateTaskDependencyRequest>();
    @Output() dependencyRemoved = new EventEmitter<TaskDependency>();

    selectedPredecessorId = '';
    selectedDependencyTypeId = '';

    get isFormValid(): boolean {
        return this.taskForm.valid;
    }

    get incomingDependencies(): TaskDependency[] {
        return this.dependencies.filter(item => item.successorId === this.currentTaskId);
    }

    get availablePredecessors(): Task[] {
        const existing = new Set(this.incomingDependencies.map(item => item.predecessorId));
        return this.tasks.filter(task => task.id !== this.currentTaskId && !existing.has(task.id));
    }

    selectPredecessor(id: string): void { this.selectedPredecessorId = id; }
    selectDependencyType(id: string): void { this.selectedDependencyTypeId = id; }
    taskName(id: string): string { return this.tasks.find(task => task.id === id)?.name || 'Select predecessor'; }
    dependencyTypeName(id: string): string { return this.dependencyTypes.find(type => type.id === id)?.name || 'Select relationship'; }

    addDependency(): void {
        if (!this.currentTaskId || !this.selectedPredecessorId || !this.selectedDependencyTypeId) return;
        this.dependencyAdded.emit({ predecessorId: this.selectedPredecessorId, successorId: this.currentTaskId,
            dependencyTypeId: this.selectedDependencyTypeId });
        this.selectedPredecessorId = '';
        this.selectedDependencyTypeId = '';
    }

    activityIcon(type: string): string {
        return type === 'comment_added' ? 'message-circle' : type === 'status_changed' ? 'arrows-exchange' :
            type === 'due_date_changed' ? 'calendar-event' : 'user-check';
    }

    selectStatus(statusId: string): void {
        this.taskForm.controls.statusId.setValue(statusId);
    }

    selectInitiative(initiativeId: string): void {
        this.taskForm.controls.initiativeId.setValue(initiativeId);
    }

    selectAssignedTo(userId: string): void {
        this.taskForm.controls.assignedToId.setValue(userId);
    }

    selectTaskColor(color: string): void {
        this.taskForm.controls.color.setValue(color);
    }

    selectTaskIcon(icon: string): void {
        this.taskForm.controls.icon.setValue(icon);
    }

    getStatusName(statusId: string): string {
        return this.statuses.find(status => status.id === statusId)?.name || 'Select status';
    }

    getInitiativeName(initiativeId: string): string {
        return this.initiatives.find(initiative => initiative.id === initiativeId)?.name || 'Select initiative';
    }

    getUserName(userId: string): string {
        return this.users.find(user => user.id === userId)?.name || 'Select user';
    }

    isTaskColorSelected(...colors: string[]): boolean {
        return colors.includes(this.taskForm.controls.color.value);
    }

    isTaskIconSelected(...icons: string[]): boolean {
        return icons.includes(this.taskForm.controls.icon.value);
    }
}
