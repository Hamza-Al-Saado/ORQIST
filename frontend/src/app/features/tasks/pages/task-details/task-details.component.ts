import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { TaskActivity } from '../../../../core/models/notification.model';
import { NotificationService } from '../../../../core/services/notification.service';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { LoaderComponent } from '../../../../shared/ui/loader/loader.component';
import { Task } from '../../models/task.model';
import { TaskService } from '../../services/task.service';
import { TaskComment } from '../../models/task-comment.model';
import { TaskDependency } from '../../models/task-dependency.model';
import { TaskCommentService } from '../../services/task-comment.service';
import { TaskDependencyService } from '../../services/task-dependency.service';

@Component({ selector: 'app-task-details', standalone: true, imports: [CommonModule, RouterLink, IconComponent, LoaderComponent], templateUrl: './task-details.component.html', styleUrl: '../../../work-details.scss' })
export class TaskDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute); private readonly tasks = inject(TaskService);
  private readonly notifications = inject(NotificationService); private readonly destroyRef = inject(DestroyRef);
  private readonly commentsService = inject(TaskCommentService); private readonly dependenciesService = inject(TaskDependencyService);
  task: Task | null = null; activity: TaskActivity[] = []; comments: TaskComment[] = []; dependencies: TaskDependency[] = []; loading = true; error = '';
  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id'); if (!id) { this.fail(); return; }
    forkJoin({ task: this.tasks.getTask(id), activity: this.notifications.getTaskActivity(id), comments: this.commentsService.getComments(), dependencies: this.dependenciesService.getAll() }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: result => { this.task = result.task; this.activity = result.activity; this.comments = result.comments.filter(item => item.taskId === id); this.dependencies = result.dependencies.filter(item => item.predecessorId === id || item.successorId === id); this.loading = false; }, error: () => this.fail() });
  }
  get daysRemaining(): number | null { return this.task?.endDate ? Math.ceil((new Date(this.task.endDate).getTime() - Date.now()) / 86400000) : null; }
  get durationDays(): number | null { return this.task?.startDate && this.task?.endDate ? Math.max(1, Math.ceil((new Date(this.task.endDate).getTime() - new Date(this.task.startDate).getTime()) / 86400000)) : null; }
  get scheduleLabel(): string { const days = this.daysRemaining; if (this.task?.progress === 100) return 'Completed'; if (days === null) return 'No due date'; if (days < 0) return `${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} overdue`; if (days === 0) return 'Due today'; return `${days} day${days === 1 ? '' : 's'} remaining`; }
  activityIcon(type: string): string { return type === 'status_changed' ? 'arrows-exchange' : type === 'task_assigned' ? 'user-check' : type === 'due_date_changed' ? 'calendar-event' : type === 'comment_added' ? 'message-circle' : 'activity'; }
  private fail(): void { this.loading = false; this.error = 'This task could not be found, or you do not have permission to view it.'; }
}
