import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { LoaderComponent } from '../../../../shared/ui/loader/loader.component';
import { Task } from '../../../tasks/models/task.model';
import { TaskService } from '../../../tasks/services/task.service';
import { Initiative } from '../../models/initiatives.model';
import { InitiativeService } from '../../services/initiative.service';

@Component({ selector: 'app-initiative-details', standalone: true, imports: [CommonModule, RouterLink, IconComponent, LoaderComponent], templateUrl: './initiative-details.component.html', styleUrl: '../../../work-details.scss' })
export class InitiativeDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute); private readonly initiatives = inject(InitiativeService); private readonly tasks = inject(TaskService); private readonly destroyRef = inject(DestroyRef);
  initiative: Initiative | null = null; relatedTasks: Task[] = []; loading = true; error = '';
  ngOnInit(): void { const id = this.route.snapshot.paramMap.get('id'); if (!id) { this.fail(); return; } forkJoin({ initiative: this.initiatives.getInitiative(id), tasks: this.tasks.getTasks() }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: result => { this.initiative = result.initiative; this.relatedTasks = result.tasks.filter(task => task.initiativeId === id); this.loading = false; }, error: () => this.fail() }); }
  get completedTasks(): number { return this.relatedTasks.filter(task => task.progress >= 100).length; }
  get overdueTasks(): number { const now = Date.now(); return this.relatedTasks.filter(task => task.progress < 100 && !!task.endDate && new Date(task.endDate).getTime() < now).length; }
  get averageProgress(): number { return this.relatedTasks.length ? Math.round(this.relatedTasks.reduce((sum, task) => sum + Number(task.progress || 0), 0) / this.relatedTasks.length) : 0; }
  get daysRemaining(): number | null { return this.initiative?.endDate ? Math.ceil((new Date(this.initiative.endDate).getTime() - Date.now()) / 86400000) : null; }
  get scheduleLabel(): string { const days = this.daysRemaining; if (this.initiative?.progress === 100) return 'Completed'; if (days === null) return 'No target date'; if (days < 0) return `${Math.abs(days)} days overdue`; if (days === 0) return 'Due today'; return `${days} days remaining`; }
  private fail(): void { this.loading = false; this.error = 'This initiative could not be found, or you do not have permission to view it.'; }
}
