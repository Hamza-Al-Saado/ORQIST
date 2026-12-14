import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { Initiative } from '../../../initiatives/models/initiatives.model';
import { InitiativeService } from '../../../initiatives/services/initiative.service';
import { Task } from '../../../tasks/models/task.model';
import { TaskService } from '../../../tasks/services/task.service';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';

@Component({ selector: 'app-dashboard-page', standalone: true, imports: [CommonModule, RouterLink, IconComponent], templateUrl: './dashboard-page.component.html', styleUrl: './dashboard-page.component.scss' })
export class DashboardPageComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly initiativesApi = inject(InitiativeService);
  private readonly tasksApi = inject(TaskService);
  private readonly destroyRef = inject(DestroyRef);
  initiatives: Initiative[] = [];
  tasks: Task[] = [];
  isLoading = true;

  ngOnInit(): void {
    forkJoin({ initiatives: this.initiativesApi.getInitiatives(), tasks: this.tasksApi.getTasks() })
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: data => { this.initiatives = data.initiatives; this.tasks = data.tasks; this.isLoading = false; },
        error: () => this.isLoading = false
      });
  }
  get greeting(): string { const hour = new Date().getHours(); return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'; }
  get activeInitiatives(): number { return this.initiatives.filter(item => item.progress < 100).length; }
  get completedTasks(): number { return this.tasks.filter(item => Number(item.progress) >= 100).length; }
  get overdueTasks(): number { return this.tasks.filter(item => Number(item.progress) < 100 && new Date(item.endDate) < new Date()).length; }
  get aiContribution(): number { return this.tasks.length ? Math.round(this.tasks.filter(item => item.isAISuggested).length / this.tasks.length * 100) : 0; }
  get averageProgress(): number { return this.initiatives.length ? Math.round(this.initiatives.reduce((sum, item) => sum + Number(item.progress || 0), 0) / this.initiatives.length) : 0; }
  get attentionTasks(): Task[] { return [...this.tasks].filter(item => Number(item.progress) < 100).sort((a, b) => +new Date(a.endDate) - +new Date(b.endDate)).slice(0, 4); }
  get featuredInitiatives(): Initiative[] { return [...this.initiatives].sort((a, b) => Number(b.progress) - Number(a.progress)).slice(0, 3); }
  isOverdue(task: Task): boolean { return Number(task.progress) < 100 && new Date(task.endDate) < new Date(); }
}
