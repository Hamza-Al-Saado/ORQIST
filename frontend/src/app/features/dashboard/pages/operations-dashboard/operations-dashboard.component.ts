import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApexAxisChartSeries, ApexNonAxisChartSeries, ChartComponent } from 'ng-apexcharts';
import { finalize, forkJoin } from 'rxjs';

import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { AiAssistantService } from '../../../ai-assistant/services/ai-assistant.service';
import { Initiative } from '../../../initiatives/models/initiatives.model';
import { InitiativeService } from '../../../initiatives/services/initiative.service';
import { Task } from '../../../tasks/models/task.model';
import { TaskService } from '../../../tasks/services/task.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';

interface DistributionItem { name: string; count: number; percentage: number; color: string; }
interface AttentionTask { task: Task; urgency: 'overdue' | 'high' | 'soon'; timing: string; }
interface InitiativeSnapshot { initiative: Initiative; total: number; completed: number; overdue: number; }
interface WorkloadItem { name: string; total: number; open: number; overdue: number; high: number; }

@Component({
  selector: 'app-operations-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, IconComponent, ChartComponent, ErrorStateComponent],
  templateUrl: './operations-dashboard.component.html',
  styleUrl: './operations-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OperationsDashboardComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly initiativesApi = inject(InitiativeService);
  private readonly tasksApi = inject(TaskService);
  private readonly aiApi = inject(AiAssistantService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly dueSoonDays = 14;

  initiatives: Initiative[] = [];
  tasks: Task[] = [];
  completed: Task[] = [];
  active: Task[] = [];
  overdue: Task[] = [];
  highPriority: Task[] = [];
  upcoming: Task[] = [];
  attentionTasks: AttentionTask[] = [];
  initiativeSnapshots: InitiativeSnapshot[] = [];
  workload: WorkloadItem[] = [];
  statusDistribution: DistributionItem[] = [];
  priorityDistribution: DistributionItem[] = [];
  averageProgress = 0;
  completionRate = 0;
  activeInitiatives = 0;
  loading = true;
  errorMessage = '';
  aiLoading = false;
  aiError = '';
  aiSummary = '';
  aiRiskCount = 0;
  aiInitiativeName = '';
  aiContributionRate = 0;
  aiSuggestedTasks = 0;
  aiSuggestedInitiatives = 0;
  statusChartSeries: ApexNonAxisChartSeries = [];
  statusChartLabels: string[] = [];
  statusChartColors: string[] = [];
  aiChartSeries: ApexNonAxisChartSeries = [0];
  deadlineChartSeries: ApexAxisChartSeries = [];
  deadlineChartCategories: string[] = [];
  initiativeChartSeries: ApexAxisChartSeries = [];
  initiativeChartCategories: string[] = [];

  ngOnInit(): void { this.loadDashboard(); }

  loadDashboard(): void {
    this.loading = true;
    this.errorMessage = '';
    forkJoin({ initiatives: this.initiativesApi.getInitiatives(), tasks: this.tasksApi.getTasks() })
      .pipe(finalize(() => { this.loading = false; this.cdr.markForCheck(); }), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ initiatives, tasks }) => {
          this.initiatives = initiatives;
          this.tasks = tasks;
          this.buildDashboardView();
        },
        error: error => this.errorMessage = error?.message || 'Dashboard data could not be loaded.'
      });
  }

  loadAiInsight(): void {
    const target = this.initiativeSnapshots[0]?.initiative;
    if (!target || this.aiLoading) return;
    this.aiLoading = true;
    this.aiError = '';
    this.aiSummary = '';
    this.aiApi.analyzeRisks(target.id)
      .pipe(finalize(() => { this.aiLoading = false; this.cdr.markForCheck(); }), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: analysis => {
          this.aiInitiativeName = analysis.initiativeName;
          this.aiRiskCount = analysis.risks.length;
          this.aiSummary = analysis.risks[0]?.recommendation || analysis.summary;
        },
        error: error => this.aiError = error?.message || 'ORQAI is unavailable right now.'
      });
  }

  initiativeName(task: Task): string {
    return task.initiativeName || this.initiatives.find(item => item.id === task.initiativeId)?.name || 'No initiative';
  }

  private buildDashboardView(): void {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const soonLimit = today + this.dueSoonDays * 86_400_000;
    const validDueDate = (task: Task): number => this.toTimestamp(task.endDate);

    this.completed = this.tasks.filter(task => task.progress >= 100);
    this.active = this.tasks.filter(task => task.progress > 0 && task.progress < 100);
    this.overdue = this.tasks.filter(task => task.progress < 100 && validDueDate(task) > 0 && validDueDate(task) < today);
    this.highPriority = this.tasks.filter(task => task.priority === 'High' && task.progress < 100);
    this.upcoming = this.tasks
      .filter(task => task.progress < 100 && validDueDate(task) >= today && validDueDate(task) <= soonLimit)
      .sort((a, b) => validDueDate(a) - validDueDate(b));
    this.averageProgress = this.tasks.length
      ? Math.round(this.tasks.reduce((sum, task) => sum + Math.max(0, Math.min(100, task.progress)), 0) / this.tasks.length)
      : 0;
    this.completionRate = this.tasks.length ? Math.round(this.completed.length * 100 / this.tasks.length) : 0;
    this.activeInitiatives = this.initiatives.filter(item => item.progress > 0 && item.progress < 100).length;
    this.aiSuggestedTasks = this.tasks.filter(task => task.isAISuggested === true).length;
    this.aiSuggestedInitiatives = this.initiatives.filter(item => item.isAISuggested === true).length;
    const totalWorkItems = this.tasks.length + this.initiatives.length;
    this.aiContributionRate = totalWorkItems
      ? Math.round((this.aiSuggestedTasks + this.aiSuggestedInitiatives) * 100 / totalWorkItems)
      : 0;
    this.aiChartSeries = [this.aiContributionRate];

    this.statusDistribution = this.buildDistribution(
      this.tasks.map(task => ({ name: task.statusName || 'Unassigned status', color: task.color || '' })),
      ['#7c5cff', '#2f80ed', '#18a779', '#f59e0b', '#ef4444', '#64748b']
    );
    this.priorityDistribution = this.buildDistribution(
      this.tasks.map(task => ({ name: task.priority || 'Not set', color: '' })),
      ['#ef4444', '#f59e0b', '#3b82f6', '#94a3b8']
    );
    this.statusChartSeries = this.statusDistribution.map(item => item.count);
    this.statusChartLabels = this.statusDistribution.map(item => item.name);
    this.statusChartColors = this.statusDistribution.map(item => item.color);

    const overdueIds = new Set(this.overdue.map(task => task.id));
    const highIds = new Set(this.highPriority.map(task => task.id));
    const upcomingIds = new Set(this.upcoming.map(task => task.id));
    this.attentionTasks = [...this.tasks]
      .filter(task => overdueIds.has(task.id) || highIds.has(task.id) || upcomingIds.has(task.id))
      .map(task => {
        const days = Math.ceil((validDueDate(task) - today) / 86_400_000);
        const urgency: AttentionTask['urgency'] = overdueIds.has(task.id) ? 'overdue' : highIds.has(task.id) ? 'high' : 'soon';
        return { task, urgency, timing: days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Due today' : `${days}d remaining` };
      })
      .sort((a, b) => this.urgencyRank(a.urgency) - this.urgencyRank(b.urgency) || validDueDate(a.task) - validDueDate(b.task))
      .slice(0, 6);

    this.initiativeSnapshots = this.initiatives.map(initiative => {
      const related = this.tasks.filter(task => task.initiativeId === initiative.id);
      return { initiative, total: related.length, completed: related.filter(task => task.progress >= 100).length, overdue: related.filter(task => overdueIds.has(task.id)).length };
    }).filter(item => item.initiative.progress < 100)
      .sort((a, b) => b.overdue - a.overdue || this.toTimestamp(a.initiative.endDate) - this.toTimestamp(b.initiative.endDate))
      .slice(0, 4);

    const teams = new Map<string, WorkloadItem>();
    this.tasks.forEach(task => {
      const name = task.assignedToName || task.assignee || 'Unassigned';
      const item = teams.get(name) || { name, total: 0, open: 0, overdue: 0, high: 0 };
      item.total++;
      if (task.progress < 100) item.open++;
      if (overdueIds.has(task.id)) item.overdue++;
      if (task.priority === 'High' && task.progress < 100) item.high++;
      teams.set(name, item);
    });
    this.workload = [...teams.values()].sort((a, b) => b.open - a.open || b.overdue - a.overdue).slice(0, 5);
    this.buildChartSeries(today);
  }

  private buildChartSeries(today: number): void {
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(today);
      date.setMonth(date.getMonth() + index);
      return { year: date.getFullYear(), month: date.getMonth(), label: date.toLocaleString('en', { month: 'short' }) };
    });
    this.deadlineChartCategories = months.map(item => item.label);
    this.deadlineChartSeries = [{
      name: 'Tasks due',
      data: months.map(item => this.tasks.filter(task => {
        const date = new Date(task.endDate);
        return Number.isFinite(date.getTime()) && date.getFullYear() === item.year && date.getMonth() === item.month;
      }).length)
    }];

    const topInitiatives = [...this.initiatives]
      .sort((a, b) => b.progress - a.progress)
      .slice(0, 6);
    this.initiativeChartCategories = topInitiatives.map(item => item.name);
    this.initiativeChartSeries = [{ name: 'Progress', data: topInitiatives.map(item => item.progress) }];
  }

  private buildDistribution(values: Array<{ name: string; color: string }>, palette: string[]): DistributionItem[] {
    const groups = new Map<string, { count: number; color: string }>();
    values.forEach(value => {
      const current = groups.get(value.name) || { count: 0, color: value.color };
      current.count++;
      if (!current.color && value.color) current.color = value.color;
      groups.set(value.name, current);
    });
    return [...groups.entries()].map(([name, value], index) => ({
      name, count: value.count, percentage: values.length ? Math.round(value.count * 100 / values.length) : 0,
      color: value.color || palette[index % palette.length]
    })).sort((a, b) => b.count - a.count);
  }

  private urgencyRank(urgency: AttentionTask['urgency']): number { return urgency === 'overdue' ? 0 : urgency === 'high' ? 1 : 2; }

  private toTimestamp(value: string | null | undefined): number {
    if (!value) return 0;
    const timestamp = new Date(value).getTime();
    return Number.isFinite(timestamp) ? timestamp : 0;
  }
}
