import { CommonModule } from '@angular/common';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { Component, DestroyRef, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { AuthService } from '../../../../core/services/auth.service';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { LookupItem } from '../../../../shared/models/lookup.model';
import { ApiImageUrlPipe } from '../../../../shared/pipes/api-image-url.pipe';
import { KanbanStatus, Task, TaskBoardColumn } from '../../models/task.model';
import { TaskComment } from '../../models/task-comment.model';
import { TaskCommentService } from '../../services/task-comment.service';
import { TaskDependency } from '../../models/task-dependency.model';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';

@Component({
    selector: 'app-task-board',
    standalone: true,
    imports: [
        CommonModule,
        DragDropModule,
        FormsModule,
        DropdownComponent,
        ApiImageUrlPipe,
        IconComponent
    ],
    templateUrl: './task-board.component.html',
    styleUrls: ['./task-board.component.scss']
})
export class TaskBoardComponent implements OnInit {
    private readonly commentService = inject(TaskCommentService);
    private readonly authService = inject(AuthService);
    private readonly destroyRef = inject(DestroyRef);
    @Input() tasks: Task[] = [];
    @Input() boardColumns: TaskBoardColumn[] = [];
    @Input() statuses: LookupItem[] = [];
    @Input() initiatives: LookupItem[] = [];
    @Input() users: LookupItem[] = [];
    @Input() movingTaskId: string | null = null;
    @Input() dependencies: TaskDependency[] = [];

    @Output() createTask = new EventEmitter<string>();
    @Output() editTask = new EventEmitter<Task>();
    @Output() deleteTask = new EventEmitter<Task>();
    @Output() statusChange = new EventEmitter<{ task: Task; status: KanbanStatus }>();

    searchTerm = '';
    selectedAssignee = '';
    selectedPriority = '';
    selectedInitiative = '';
    sortBy: 'endDate' | 'priority' | 'progress' = 'endDate';
    collapsedStatusIds = new Set<string>();
    expandedTaskIds = new Set<string>();
    openCommentsTaskId: string | null = null;
    comments: TaskComment[] = [];
    commentDrafts: Partial<Record<string, string>> = {};
    isLoadingComments = false;
    savingCommentTaskId: string | null = null;
    editingCommentId: string | null = null;
    editCommentDraft = '';
    updatingCommentId: string | null = null;
    deletingCommentId: string | null = null;
    commentsError = '';
    private statusOrder: string[] = [];

    private readonly unknownStatusName = 'Unknown Status';
    private readonly fallbackColors = [
        '#2563eb',
        '#059669',
        '#d97706',
        '#dc2626',
        '#7c3aed',
        '#0891b2',
        '#be123c',
        '#475569'
    ];

    ngOnInit(): void {
        this.loadComments();
    }

    toggleComments(taskId: string): void {
        this.openCommentsTaskId = this.openCommentsTaskId === taskId ? null : taskId;
        this.commentsError = '';
    }

    closeComments(): void {
        this.openCommentsTaskId = null;
        this.commentsError = '';
    }

    isCommentsOpen(taskId: string): boolean {
        return this.openCommentsTaskId === taskId;
    }

    getTaskComments(taskId: string): TaskComment[] {
        return this.comments
            .filter(comment => comment.taskId === taskId)
            .sort((first, second) => this.getCommentTime(first) - this.getCommentTime(second));
    }

    getCommentAuthor(comment: TaskComment): string {
        return this.users.find(user => user.id === comment.userId)?.name || 'Unknown user';
    }

    getCommentInitials(comment: TaskComment): string {
        return this.getCommentAuthor(comment)
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map(part => part[0]?.toUpperCase())
            .join('') || '?';
    }

    isCommentOwner(comment: TaskComment): boolean {
        return !!comment.userId && comment.userId === this.authService.getUserId();
    }

    startEditingComment(comment: TaskComment): void {
        if (!this.isCommentOwner(comment)) return;
        this.editingCommentId = comment.id;
        this.editCommentDraft = comment.content;
        this.commentsError = '';
    }

    cancelEditingComment(): void {
        this.editingCommentId = null;
        this.editCommentDraft = '';
    }

    saveEditedComment(comment: TaskComment): void {
        const content = this.editCommentDraft.trim();
        if (!content || !comment.taskId || !comment.userId || !this.isCommentOwner(comment)) return;

        this.updatingCommentId = comment.id;
        this.commentsError = '';
        this.commentService.updateComment(comment.id, { content, userId: comment.userId, taskId: comment.taskId })
            .pipe(
                finalize(() => this.updatingCommentId = null),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: updated => {
                    this.comments = this.comments.map(item => item.id === updated.id ? updated : item);
                    this.cancelEditingComment();
                },
                error: error => this.commentsError = error.message || 'Unable to update comment.'
            });
    }

    deleteComment(comment: TaskComment): void {
        if (!this.isCommentOwner(comment) || this.deletingCommentId) return;

        this.deletingCommentId = comment.id;
        this.commentsError = '';
        this.commentService.deleteComment(comment.id)
            .pipe(
                finalize(() => this.deletingCommentId = null),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: () => {
                    this.comments = this.comments.filter(item => item.id !== comment.id);
                    if (this.editingCommentId === comment.id) this.cancelEditingComment();
                },
                error: error => this.commentsError = error.message || 'Unable to delete comment.'
            });
    }

    addComment(task: Task): void {
        const content = (this.commentDrafts[task.id] || '').trim();
        const userId = this.authService.getUserId();

        if (!content || !userId || this.savingCommentTaskId) {
            if (!userId) this.commentsError = 'Your user session could not be identified.';
            return;
        }

        this.savingCommentTaskId = task.id;
        this.commentsError = '';
        this.commentService.createComment({ content, userId, taskId: task.id })
            .pipe(
                finalize(() => this.savingCommentTaskId = null),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: comment => {
                    this.comments = [...this.comments, comment];
                    this.commentDrafts[task.id] = '';
                },
                error: error => this.commentsError = error.message || 'Unable to add comment.'
            });
    }

    private loadComments(): void {
        this.isLoadingComments = true;
        this.commentService.getComments()
            .pipe(
                finalize(() => this.isLoadingComments = false),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                next: comments => this.comments = comments,
                error: error => this.commentsError = error.message || 'Unable to load comments.'
            });
    }

    private getCommentTime(comment: TaskComment): number {
        const time = comment.createdAt ? new Date(comment.createdAt).getTime() : 0;
        return Number.isNaN(time) ? 0 : time;
    }

    get filteredTasks(): Task[] {
        const search = this.searchTerm.trim().toLowerCase();

        return this.sortTasks(this.boardTasks.filter(task => {
            const assignee = this.getAssigneeName(task);
            const initiative = this.getInitiativeName(task);
            const matchesSearch = !search
                || task.name?.toLowerCase().includes(search)
                || task.description?.toLowerCase().includes(search);
            const matchesAssignee = !this.selectedAssignee
                || task.assignedToId === this.selectedAssignee
                || assignee === this.selectedAssignee;
            const matchesPriority = !this.selectedPriority || task.priority === this.selectedPriority;
            const matchesInitiative = !this.selectedInitiative
                || task.initiativeId === this.selectedInitiative
                || initiative === this.selectedInitiative;

            return matchesSearch && matchesAssignee && matchesPriority && matchesInitiative;
        }));
    }

    get columns(): KanbanStatus[] {
        const statuses = new Map<string, KanbanStatus>();

        for (const column of this.boardColumns) {
            const status = this.createStatusFromColumn(column);
            statuses.set(status.id, status);
        }

        for (const task of this.boardTasks) {
            const status = this.createStatus(task);
            statuses.set(status.id, status);
        }

        const tasksByStatus = new Map<string, Task[]>();
        for (const task of this.filteredTasks) {
            const key = this.getStatusKey(task);
            tasksByStatus.set(key, [...(tasksByStatus.get(key) ?? []), task]);
        }

        const columns = Array.from(statuses.values()).map(status => ({
            ...status,
            tasks: tasksByStatus.get(status.id) ?? []
        }));

        if (!this.statusOrder.length) {
            return columns;
        }

        const order = new Map(this.statusOrder.map((id, index) => [id, index]));
        return columns.sort((first, second) =>
            (order.get(first.id) ?? Number.MAX_SAFE_INTEGER)
            - (order.get(second.id) ?? Number.MAX_SAFE_INTEGER)
        );
    }

    get dropListIds(): string[] {
        return this.columns.map(column => this.getDropListId(column.id));
    }

    get shownTasksCount(): number {
        return this.filteredTasks.length;
    }

    get totalTasksCount(): number {
        return this.boardTasks.length;
    }

    get selectedCommentsTask(): Task | null {
        if (!this.openCommentsTaskId) return null;
        return this.boardTasks.find(task => task.id === this.openCommentsTaskId) ?? null;
    }

    get assigneeOptions(): string[] {
        const names = this.boardTasks
            .map(task => this.getAssigneeName(task))
            .filter(name => name && name !== 'Unassigned');

        return Array.from(new Set(names));
    }

    get initiativeOptions(): string[] {
        const names = this.boardTasks
            .map(task => this.getInitiativeName(task))
            .filter(Boolean);

        return Array.from(new Set(names));
    }

    get hasFilters(): boolean {
        return !!this.searchTerm || !!this.selectedAssignee || !!this.selectedPriority || !!this.selectedInitiative;
    }

    clearFilters(): void {
        this.searchTerm = '';
        this.selectedAssignee = '';
        this.selectedPriority = '';
        this.selectedInitiative = '';
    }

    toggleStatus(statusId: string): void {
        if (this.collapsedStatusIds.has(statusId)) {
            this.collapsedStatusIds.delete(statusId);
            return;
        }

        this.collapsedStatusIds.add(statusId);
    }

    isStatusCollapsed(statusId: string): boolean {
        return this.collapsedStatusIds.has(statusId);
    }

    toggleTask(taskId: string): void {
        if (this.expandedTaskIds.has(taskId)) {
            this.expandedTaskIds.delete(taskId);
            return;
        }

        this.expandedTaskIds.add(taskId);
    }

    isTaskCollapsed(taskId: string): boolean {
        return !this.expandedTaskIds.has(taskId);
    }

    onTaskDropped(event: CdkDragDrop<Task[]>, targetStatus: KanbanStatus): void {
        const task = event.item.data as Task;

        if (!task || this.getStatusKey(task) === targetStatus.id) {
            return;
        }

        this.statusChange.emit({ task, status: targetStatus });
    }

    onStatusDropped(event: CdkDragDrop<KanbanStatus[]>): void {
        if (event.previousIndex === event.currentIndex) return;

        const orderedIds = this.columns.map(column => column.id);
        moveItemInArray(orderedIds, event.previousIndex, event.currentIndex);
        this.statusOrder = orderedIds;
    }

    getDropListId(statusId: string): string {
        return `task-board-${this.toDomSafeId(statusId)}`;
    }

    getTaskColor(task: Task): string {
        return task.color || this.getStatusLookup(task.statusId)?.color || this.getFallbackColor(this.getStatusKey(task));
    }

    getTaskIcon(task: Task): string {
        return task.icon || 'ti ti-checkbox';
    }

    getAssigneeName(task: Task): string {
        return task.assignedToName
            || task.assignee
            || this.users.find(user => user.id === task.assignedToId)?.name
            || 'Unassigned';
    }

    getInitiativeName(task: Task): string {
        return task.initiativeName
            || this.initiatives.find(initiative => initiative.id === task.initiativeId)?.name
            || '';
    }

    getInitials(task: Task): string {
        const assignee = this.getAssigneeName(task);
        if (assignee === 'Unassigned') {
            return 'UA';
        }

        return assignee
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map(part => part[0]?.toUpperCase())
            .join('') || 'UA';
    }

    getPriorityClass(priority?: Task['priority']): string {
        return `priority-${(priority ?? 'Medium').toLowerCase()}`;
    }

    isMoving(task: Task): boolean {
        return this.movingTaskId === task.id;
    }

    getBlockingDependencies(task: Task): TaskDependency[] {
        return this.dependencies.filter(dependency => {
            if (dependency.successorId !== task.id) return false;
            const predecessor = this.boardTasks.find(item => item.id === dependency.predecessorId);
            return !predecessor || predecessor.progress < 100;
        });
    }

    isBlocked(task: Task): boolean { return this.getBlockingDependencies(task).length > 0; }

    private createStatus(task: Task): KanbanStatus {
        const key = this.getStatusKey(task);
        const lookup = this.getStatusLookup(task.statusId);
        const name = task.statusName?.trim() || lookup?.name || this.unknownStatusName;

        return {
            id: key,
            statusId: task.statusId || key,
            name,
            color: task.color || lookup?.color || this.getFallbackColor(key),
            tasks: []
        };
    }

    private createStatusFromColumn(column: TaskBoardColumn): KanbanStatus {
        const key = column.statusId || column.statusName || this.unknownStatusName;

        return {
            id: key,
            statusId: column.statusId,
            name: column.statusName || this.unknownStatusName,
            color: column.color || this.getFallbackColor(key),
            tasks: []
        };
    }

    private get boardTasks(): Task[] {
        if (this.boardColumns.length) {
            return this.boardColumns.flatMap(column => column.tasks);
        }

        return this.tasks;
    }

    private getStatusKey(task: Task): string {
        return task.statusId?.trim() || task.statusName?.trim() || this.unknownStatusName;
    }

    private getStatusLookup(statusId: string): LookupItem | undefined {
        return this.statuses.find(status => status.id === statusId);
    }

    private sortTasks(tasks: Task[]): Task[] {
        const priorityWeight: Record<NonNullable<Task['priority']>, number> = {
            High: 3,
            Medium: 2,
            Low: 1
        };

        return [...tasks].sort((first, second) => {
            if (this.sortBy === 'priority') {
                return (priorityWeight[second.priority ?? 'Medium'] - priorityWeight[first.priority ?? 'Medium'])
                    || this.compareDates(first.endDate, second.endDate);
            }

            if (this.sortBy === 'progress') {
                return (second.progress ?? 0) - (first.progress ?? 0)
                    || this.compareDates(first.endDate, second.endDate);
            }

            return this.compareDates(first.endDate, second.endDate);
        });
    }

    private compareDates(first: string, second: string): number {
        const firstTime = new Date(first).getTime();
        const secondTime = new Date(second).getTime();

        return (Number.isNaN(firstTime) ? Number.MAX_SAFE_INTEGER : firstTime)
            - (Number.isNaN(secondTime) ? Number.MAX_SAFE_INTEGER : secondTime);
    }

    private getFallbackColor(value: string): string {
        let hash = 0;

        for (let index = 0; index < value.length; index++) {
            hash = value.charCodeAt(index) + ((hash << 5) - hash);
        }

        return this.fallbackColors[Math.abs(hash) % this.fallbackColors.length];
    }

    private toDomSafeId(value: string): string {
        return value.replace(/[^a-zA-Z0-9_-]/g, '-');
    }
}
