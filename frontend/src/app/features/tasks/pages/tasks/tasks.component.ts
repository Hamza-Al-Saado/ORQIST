import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { TaskActivity } from '../../../../core/models/notification.model';

import { ItemsToolbarComponent, ItemsViewMode } from '../../../../shared/components/items-toolbar/items-toolbar.component';
import { LookupItem } from '../../../../shared/models/lookup.model';
import { LookupService } from '../../../../shared/services/lookup.service';
import { WorkItemCardComponent } from '../../../../shared/components/work-item-card/work-item-card.component';
import { ConfirmDialogComponent } from '../../../../shared/ui/confirm-dialog/confirm-dialog.component';
import { DataTableCellDirective } from '../../../../shared/ui/data-table/data-table-cell.directive';
import { DataTableComponent } from '../../../../shared/ui/data-table/data-table.component';
import { DataTableAction, DataTableColumn } from '../../../../shared/ui/data-table/data-table.types';
import { AppModalComponent } from '../../../../shared/ui/modal/modal.component';
import { ButtonComponent } from '../../../../shared/ui/button/button.component';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { AiAssistantService } from '../../../ai-assistant/services/ai-assistant.service';
import { KanbanStatus, Task, TaskBoardColumn } from '../../models/task.model';
import { TaskFormControls } from '../../models/task-form.types';
import { TaskService } from '../../services/task.service';
import { TaskDependencyService } from '../../services/task-dependency.service';
import { CreateTaskDependencyRequest, TaskDependency } from '../../models/task-dependency.model';
import { TaskBoardComponent } from '../../components/task-board/task-board.component';
import { TaskFormModalComponent } from '../../components/task-form-modal/task-form-modal.component';
import { TaskGanttComponent } from '../../components/task-gantt/task-gantt.component';
import { ClickOutsideDirective } from '../../../../shared/directives/click-outside.directive';
import { ListSkeletonComponent } from '../../../../shared/components/list-skeleton/list-skeleton.component';
import {
    buildTaskFormData,
    createEmptyTaskFormValue,
    getTaskImageFileUrl,
    mapTaskToFormValue
} from '../../functions/task-form.functions';

@Component({
    selector: 'app-tasks',
    standalone: true,
    imports: [
        CommonModule,
        ItemsToolbarComponent,
        WorkItemCardComponent,
        TaskBoardComponent,
        TaskFormModalComponent,
        TaskGanttComponent,
        DataTableComponent,
        DataTableCellDirective,
        ConfirmDialogComponent,
        AppModalComponent,
        ButtonComponent,
        IconComponent,
        EmptyStateComponent,
        ErrorStateComponent
        ,DropdownComponent
        ,ClickOutsideDirective,
        RouterLink
        ,ListSkeletonComponent
    ],
    templateUrl: './tasks.component.html',
    styleUrls: ['./tasks.component.scss']
})
export class TasksComponent implements OnInit {
    private readonly taskService = inject(TaskService);
    private readonly taskDependencyService = inject(TaskDependencyService);
    private readonly notificationService = inject(NotificationService);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly lookupService = inject(LookupService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly aiAssistant = inject(AiAssistantService);
    readonly auth = inject(AuthService);

    viewMode: ItemsViewMode = 'grid';
    isTaskModalOpen = false;
    isLoadingTasks = false;
    isLoadingTaskLookups = false;
    isSavingTask = false;
    loadingTasksError = '';
    taskFormError = '';
    editingTaskId: string | null = null;
    deletingTaskId: string | null = null;
    taskPendingDelete: Task | null = null;
    selectedTask: Task | null = null;
    taskSearch = '';
    assignedToFilter = '';
    statusFilter = '';
    initiativeFilter = '';
    showAdvancedFilters = false;
    pageNumber = 1;
    readonly pageSize = 12;
    totalCount = 0;
    totalPages = 0;
    selectedImagePreviewUrl = '';
    currentTaskImageUrl = '';
    imageValidationError = '';
    movingTaskId: string | null = null;
    dependencies: TaskDependency[] = [];
    dependencyTypes: LookupItem[] = [];
    dependencyError = '';
    dependencyBusy = false;
    taskActivity: TaskActivity[] = [];
    activityLoading = false;
    selectedAiTask: Task | null = null;
    aiMode: 'critical' | 'chat' = 'chat';
    aiLoading = false;
    aiError = '';
    aiResponse = '';
    aiQuestion = '';

    readonly taskForm = new FormGroup<TaskFormControls>({
        name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        description: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        startDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        endDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        progress: new FormControl<number | null>(null, [
            Validators.required,
            Validators.min(0),
            Validators.max(100)
        ]),
        statusId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        initiativeId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        assignedToId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        color: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        icon: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
        image: new FormControl<File | null>(null)
    });
    tasks: Task[] = [];
    taskBoardColumns: TaskBoardColumn[] = [];
    statuses: LookupItem[] = [];
    initiatives: LookupItem[] = [];
    users: LookupItem[] = [];
    private readonly maxImageSizeBytes = 5 * 1024 * 1024;
    private lastListRequestKey = '';

    readonly tableColumns: DataTableColumn[] = [
        { key: 'name', label: 'Name' },
        { key: 'statusId', label: 'Status' },
        { key: 'initiativeId', label: 'Initiative' },
        { key: 'assignedToId', label: 'Assigned To' },
        { key: 'progress', label: 'Progress' },
        { key: 'endDate', label: 'Due Date' }
    ];

    readonly taskActions: DataTableAction<Task>[] = [
        {
            label: 'Analyze criticality',
            icon: 'flame',
            onClick: task => this.analyzeTaskCriticality(task)
        },
        {
            label: 'Improve with ORQIST',
            icon: 'sparkles',
            onClick: task => this.openTaskAiChat(task)
        },
        {
            label: 'Edit',
            icon: 'edit',
            onClick: task => this.openEditTaskModal(task)
        },
        {
            label: 'Delete',
            icon: 'trash',
            variant: 'danger',
            disabled: task => this.deletingTaskId === task.id,
            onClick: task => this.openDeleteTaskDialog(task)
        }
    ];

    selectTask(task: Task): void {
        this.selectedTask = this.selectedTask?.id === task.id ? null : task;
    }

    clearTaskSelection(): void {
        this.selectedTask = null;
    }

    onTaskSearch(value: string): void {
        this.taskSearch = value.trim();
        this.pageNumber = 1;
        this.selectedTask = null;
        this.updateUrl(true);
    }

    get filteredTasks(): Task[] {
        return this.tasks;
    }

    get filteredTaskBoardColumns(): TaskBoardColumn[] {
        const visibleIds = new Set(this.filteredTasks.map(task => task.id));
        return this.taskBoardColumns.map(column => {
            const tasks = column.tasks.filter(task => visibleIds.has(task.id));
            return { ...column, tasks, taskCount: tasks.length };
        });
    }

    analyzeTaskCriticality(task: Task): void {
        this.openAiPanel(task, 'critical');
        if (!task.initiativeId) {
            this.aiError = 'This task must belong to an initiative before ORQIST can analyze its criticality.';
            return;
        }
        this.aiLoading = true;
        this.aiAssistant.analyzeCriticalTasks(task.initiativeId).pipe(
            finalize(() => this.aiLoading = false), takeUntilDestroyed(this.destroyRef)
        ).subscribe({
            next: analysis => {
                const item = analysis.criticalTasks.find(result => result.taskId === task.id);
                this.aiResponse = item
                    ? `${item.criticalityLevel} · ${item.criticalityScore}/100\n\nWhy it matters\n${item.reason}\n\nRecommended action\n${item.recommendation}`
                    : `ORQIST did not identify “${task.name}” as a critical task in ${analysis.initiativeName}.\n\n${analysis.summary}`;
            },
            error: error => this.aiError = error.message
        });
    }

    openTaskAiChat(task: Task): void {
        this.openAiPanel(task, 'chat');
        this.aiQuestion = 'What can be improved in this task?';
    }

    askAboutTask(): void {
        if (!this.selectedAiTask || !this.aiQuestion.trim() || this.aiLoading) return;
        const task = this.selectedAiTask;
        const prompt = `You are ORQIST, an execution coach inside ORQIST. Review only the task below and answer the user's question with specific, practical improvements.\n\nTask: ${task.name}\nDescription: ${task.description}\nProgress: ${task.progress}%\nStart: ${task.startDate}\nEnd: ${task.endDate}\nInitiative: ${this.getTaskInitiativeName(task)}\nStatus: ${this.getTaskStatusName(task)}\n\nUser question: ${this.aiQuestion.trim()}`;
        this.aiLoading = true; this.aiError = '';
        this.aiAssistant.chat(prompt).pipe(
            finalize(() => this.aiLoading = false), takeUntilDestroyed(this.destroyRef)
        ).subscribe({ next: result => this.aiResponse = result.answer, error: error => this.aiError = error.message });
    }

    closeAiPanel(): void {
        this.selectedAiTask = null; this.aiResponse = ''; this.aiError = ''; this.aiQuestion = '';
    }

    private openAiPanel(task: Task, mode: 'critical' | 'chat'): void {
        this.selectedAiTask = task; this.aiMode = mode; this.aiResponse = ''; this.aiError = ''; this.aiQuestion = '';
    }

    ngOnInit(): void {
        this.loadTaskLookups();
        this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
            const view = params.get('view');
            this.viewMode = view === 'list' || view === 'board' || view === 'gantt' ? view : 'grid';
            this.taskSearch = params.get('q') ?? '';
            this.assignedToFilter = params.get('user') ?? '';
            this.statusFilter = params.get('status') ?? '';
            this.initiativeFilter = params.get('initiative') ?? '';
            this.pageNumber = this.readPage(params.get('page'));
            const filtersState = params.get('filters');
            this.showAdvancedFilters = filtersState === 'open' || (filtersState !== 'closed' && this.hasActiveFilters);
            this.selectedTask = null;
            const requestKey = [this.taskSearch, this.assignedToFilter, this.statusFilter, this.initiativeFilter, this.pageNumber].join('|');
            if (requestKey !== this.lastListRequestKey) {
                this.lastListRequestKey = requestKey;
                this.loadTasks();
            }
        });
    }

    loadTasks(): void {
        this.isLoadingTasks = true;
        this.loadingTasksError = '';

        forkJoin({
            tasks: this.taskService.getTasksPage(this.activeFilters, this.pageNumber, this.pageSize),
            board: this.taskService.getTaskBoard(),
            dependencies: this.taskDependencyService.getAll()
        })
            .pipe(
                finalize(() => this.isLoadingTasks = false),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: result => {
                    this.tasks = result.tasks.items;
                    this.pageNumber = result.tasks.pageNumber;
                    this.totalCount = result.tasks.totalCount;
                    this.totalPages = result.tasks.totalPages;
                    this.taskBoardColumns = result.board;
                    this.dependencies = result.dependencies;
                    const requestedTaskId = this.route.snapshot.queryParamMap.get('taskId');
                    const requestedTask = requestedTaskId ? this.tasks.find(task => task.id === requestedTaskId) : null;
                    if (requestedTask) this.openEditTaskModal(requestedTask);
                },
                error: error => this.loadingTasksError = error.message
            });
    }

    loadTaskBoard(): void {
        this.taskService.getTaskBoard()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: board => this.taskBoardColumns = board,
                error: error => this.loadingTasksError = error.message
            });
    }

    loadTaskLookups(): void {
        this.isLoadingTaskLookups = true;

        forkJoin({
            statuses: this.lookupService.getStatuses(),
            initiatives: this.lookupService.getInitiatives(),
            users: this.lookupService.getUsers()
            ,dependencyTypes: this.lookupService.getDependencyTypes()
        })
            .pipe(
                finalize(() => this.isLoadingTaskLookups = false),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: lookups => {
                    this.statuses = lookups.statuses;
                    this.initiatives = lookups.initiatives;
                    this.users = lookups.users;
                    this.dependencyTypes = lookups.dependencyTypes;
                },
                error: error => this.taskFormError = error.message
            });
    }

    onChangeView(mode: ItemsViewMode): void {
        this.viewMode = mode;
        this.updateUrl();
    }

    toggleFilters(): void {
        this.showAdvancedFilters = !this.showAdvancedFilters;
        this.updateUrl(true);
    }

    setFilter(filter: 'assignedTo' | 'status' | 'initiative', value: string): void {
        if (filter === 'assignedTo') this.assignedToFilter = value;
        if (filter === 'status') this.statusFilter = value;
        if (filter === 'initiative') this.initiativeFilter = value;
        this.pageNumber = 1;
        this.selectedTask = null;
        this.updateUrl();
    }

    clearFilters(): void {
        this.assignedToFilter = '';
        this.statusFilter = '';
        this.initiativeFilter = '';
        this.pageNumber = 1;
        this.selectedTask = null;
        this.updateUrl();
    }

    get hasActiveFilters(): boolean {
        return !!(this.assignedToFilter || this.statusFilter || this.initiativeFilter);
    }

    get pageNumbers(): number[] {
        const start = Math.max(1, Math.min(this.pageNumber - 2, this.totalPages - 4));
        return Array.from({ length: Math.min(5, this.totalPages) }, (_, index) => start + index);
    }

    get pageEnd(): number { return Math.min(this.pageNumber * this.pageSize, this.totalCount); }

    goToPage(page: number): void {
        if (page < 1 || page > this.totalPages || page === this.pageNumber) return;
        this.pageNumber = page;
        this.selectedTask = null;
        this.updateUrl();
    }

    filterLabel(items: LookupItem[], id: string, fallback: string): string {
        return items.find(item => item.id === id)?.name || fallback;
    }

    private get activeFilters() {
        return {
            assignedToId: this.assignedToFilter || undefined,
            statusId: this.statusFilter || undefined,
            initiativeId: this.initiativeFilter || undefined
            ,search: this.taskSearch || undefined
        };
    }

    private updateUrl(replaceUrl = false): void {
        void this.router.navigate([], {
            relativeTo: this.route,
            queryParamsHandling: 'merge',
            replaceUrl,
            queryParams: {
                q: this.taskSearch || null,
                user: this.assignedToFilter || null,
                status: this.statusFilter || null,
                initiative: this.initiativeFilter || null,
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

    openCreateTaskModal(statusId = ''): void {
        this.editingTaskId = null;
        this.resetTaskForm();
        if (statusId) {
            this.taskForm.controls.statusId.setValue(statusId);
        }
        this.taskFormError = '';
        this.dependencyError = '';
        this.clearImageSelection();
        this.currentTaskImageUrl = '';
        this.isTaskModalOpen = true;
    }

    openEditTaskModal(task: Task): void {
        this.editingTaskId = task.id;
        this.resetTaskForm(mapTaskToFormValue(task));
        this.taskFormError = '';
        this.dependencyError = '';
        this.clearImageSelection();
        this.currentTaskImageUrl = task.imageId ? getTaskImageFileUrl(task.imageId) : '';
        this.isTaskModalOpen = true;
        this.loadTaskActivity(task.id);
    }

    closeTaskModal(): void {
        this.isTaskModalOpen = false;
        this.taskFormError = '';
        this.dependencyError = '';
        this.editingTaskId = null;
        this.resetTaskForm();
        this.clearImageSelection();
        this.currentTaskImageUrl = '';
        this.taskActivity = [];
    }

    private loadTaskActivity(taskId: string): void {
        this.activityLoading = true;
        this.notificationService.getTaskActivity(taskId).pipe(
            finalize(() => this.activityLoading = false), takeUntilDestroyed(this.destroyRef)
        ).subscribe({ next: items => this.taskActivity = items, error: () => this.taskActivity = [] });
    }

    addTaskDependency(request: CreateTaskDependencyRequest): void {
        if (this.dependencyBusy) return;
        this.dependencyBusy = true;
        this.dependencyError = '';
        this.taskDependencyService.create(request).pipe(
            finalize(() => this.dependencyBusy = false), takeUntilDestroyed(this.destroyRef)
        ).subscribe({
            next: dependency => {
                const predecessor = this.tasks.find(task => task.id === dependency.predecessorId);
                const successor = this.tasks.find(task => task.id === dependency.successorId);
                const type = this.dependencyTypes.find(item => item.id === dependency.dependencyTypeId);
                this.dependencies = [...this.dependencies, { ...dependency, predecessorName: predecessor?.name,
                    successorName: successor?.name, dependencyTypeName: type?.name }];
            },
            error: error => this.dependencyError = error.message || 'Unable to add dependency.'
        });
    }

    removeTaskDependency(dependency: TaskDependency): void {
        if (this.dependencyBusy) return;
        this.dependencyBusy = true;
        this.dependencyError = '';
        this.taskDependencyService.delete(dependency.id).pipe(
            finalize(() => this.dependencyBusy = false), takeUntilDestroyed(this.destroyRef)
        ).subscribe({
            next: () => this.dependencies = this.dependencies.filter(item => item.id !== dependency.id),
            error: error => this.dependencyError = error.message || 'Unable to remove dependency.'
        });
    }

    saveTask(): void {
        if (!this.isTaskFormValid) {
            this.taskForm.markAllAsTouched();
            this.taskFormError = 'Please complete all required fields.';
            return;
        }

        if (this.imageValidationError) {
            this.taskFormError = this.imageValidationError;
            return;
        }

        this.isSavingTask = true;
        this.taskFormError = '';
        const payload = buildTaskFormData(this.taskForm.getRawValue());

        if (this.editingTaskId) {
            this.taskService.updateTask(this.editingTaskId, payload)
                .pipe(
                    finalize(() => this.isSavingTask = false),
                    takeUntilDestroyed(this.destroyRef)
                )
                .subscribe({
                next: updatedTask => {
                    this.tasks = this.tasks.map(task =>
                        task.id === updatedTask.id ? updatedTask : task
                    );
                    if (this.selectedTask?.id === updatedTask.id) this.selectedTask = updatedTask;
                    this.loadTaskBoard();
                    this.closeTaskModal();
                },
                    error: error => this.taskFormError = error.message
                });

            return;
        }

        this.taskService.createTask(payload)
            .pipe(
                finalize(() => this.isSavingTask = false),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: createdTask => {
                    this.tasks = [createdTask, ...this.tasks];
                    this.loadTaskBoard();
                    this.closeTaskModal();
                },
                error: error => this.taskFormError = error.message
            });
    }

    openDeleteTaskDialog(task: Task): void {
        this.taskPendingDelete = task;
    }

    closeDeleteTaskDialog(): void {
        if (this.deletingTaskId) {
            return;
        }

        this.taskPendingDelete = null;
    }

    confirmDeleteTask(): void {
        if (!this.taskPendingDelete) {
            return;
        }

        const taskId = this.taskPendingDelete.id;
        this.deletingTaskId = taskId;
        this.loadingTasksError = '';

        this.taskService.deleteTask(taskId)
            .pipe(
                finalize(() => this.deletingTaskId = null),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: () => {
                    this.tasks = this.tasks.filter(item => item.id !== taskId);
                    if (this.selectedTask?.id === taskId) this.selectedTask = null;
                    this.loadTaskBoard();
                    this.taskPendingDelete = null;
                },
                error: error => this.loadingTasksError = error.message
            });
    }

    onBoardStatusChange(event: { task: Task; status: KanbanStatus }): void {
        const previousTasks = [...this.tasks];
        const previousBoardColumns = this.taskBoardColumns.map(column => ({
            ...column,
            tasks: [...column.tasks]
        }));
        const updatedTask: Task = {
            ...event.task,
            statusId: event.status.statusId ?? '',
            statusName: event.status.name
        };

        this.tasks = this.tasks.map(task =>
            task.id === event.task.id ? updatedTask : task
        );
        if (this.selectedTask?.id === updatedTask.id) this.selectedTask = updatedTask;
        this.taskBoardColumns = this.moveTaskToBoardColumn(updatedTask, event.status);
        this.movingTaskId = event.task.id;
        this.loadingTasksError = '';

        this.taskService.updateTaskStatus(event.task.id, event.status.statusId)
            .pipe(
                finalize(() => this.movingTaskId = null),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: savedTask => {
                    this.tasks = this.tasks.map(task =>
                        task.id === savedTask.id ? savedTask : task
                    );
                    if (this.selectedTask?.id === savedTask.id) this.selectedTask = savedTask;
                    this.loadTaskBoard();
                },
                error: error => {
                    this.tasks = previousTasks;
                    this.taskBoardColumns = previousBoardColumns;
                    if (this.selectedTask?.id === event.task.id) {
                        this.selectedTask = previousTasks.find(task => task.id === event.task.id) ?? null;
                    }
                    this.loadingTasksError = error.message || 'Unable to update task status.';
                }
            });
    }

    get totalTasks(): number {
        return this.tasks.length;
    }

    get activeTasks(): number {
        return this.tasks.filter(task =>
            task.progress > 0 && task.progress < 100
        ).length;
    }

    get completedTasks(): number {
        return this.tasks.filter(task => task.progress >= 100).length;
    }

    get averageProgress(): number {
        if (!this.tasks.length) {
            return 0;
        }

        const totalProgress = this.tasks.reduce(
            (total, task) => total + task.progress,
            0
        );

        return Math.round(totalProgress / this.tasks.length);
    }

    get isTaskFormValid(): boolean {
        return this.taskForm.valid;
    }

    get modalTitle(): string {
        return this.editingTaskId ? 'Edit Task' : 'Create Task';
    }

    get modalActionLabel(): string {
        return this.editingTaskId ? 'Save Changes' : 'Create Task';
    }

    get deleteTaskMessage(): string {
        if (!this.taskPendingDelete) {
            return '';
        }

        return `This will permanently delete "${this.taskPendingDelete.name}". This action cannot be undone.`;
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

        this.taskForm.controls.image.setValue(file);
        this.selectedImagePreviewUrl = URL.createObjectURL(file);
    }

    getCardStatusName(statusId: string): string {
        return this.statuses.find(status => status.id === statusId)?.name || '';
    }

    getTaskStatusName(task: Task): string {
        return task.statusName
            || this.statuses.find(status => status.id === task.statusId)?.name
            || 'Unknown Status';
    }

    getTaskInitiativeName(task: Task): string {
        return task.initiativeName
            || this.initiatives.find(initiative => initiative.id === task.initiativeId)?.name
            || 'No initiative';
    }

    getTaskAssignedToName(task: Task): string {
        return task.assignedToName
            || this.users.find(user => user.id === task.assignedToId)?.name
            || 'Unassigned';
    }

    getCardUserName(userId: string): string {
        return this.users.find(user => user.id === userId)?.name || '';
    }

    get imagePreviewUrl(): string {
        return this.selectedImagePreviewUrl || this.currentTaskImageUrl;
    }

    get imagePreviewAlt(): string {
        return this.selectedImagePreviewUrl ? 'Selected task image preview' : 'Current task image';
    }

    private clearImageSelection(): void {
        if (this.selectedImagePreviewUrl) {
            URL.revokeObjectURL(this.selectedImagePreviewUrl);
        }

        this.selectedImagePreviewUrl = '';
        this.imageValidationError = '';
        this.taskForm.controls.image.setValue(null);
    }

    private resetTaskForm(value = createEmptyTaskFormValue()): void {
        this.taskForm.reset(value);
    }

    private moveTaskToBoardColumn(taskToMove: Task, targetStatus: KanbanStatus): TaskBoardColumn[] {
        return this.taskBoardColumns.map(column => {
            const isTargetColumn = (column.statusId ?? column.statusName) === targetStatus.id;
            const tasks = column.tasks.filter(task => task.id !== taskToMove.id);

            if (isTargetColumn) {
                tasks.push(taskToMove);
            }

            return {
                ...column,
                taskCount: tasks.length,
                tasks
            };
        });
    }
}
