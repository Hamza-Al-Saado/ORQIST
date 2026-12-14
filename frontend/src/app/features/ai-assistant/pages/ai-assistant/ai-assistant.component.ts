import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';

import { Initiative } from '../../../initiatives/models/initiatives.model';
import { InitiativeService } from '../../../initiatives/services/initiative.service';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { AiAssistantService } from '../../services/ai-assistant.service';
import { CriticalTasksAnalysis, GeneratedInitiative, GeneratedTasksPreview, RiskAnalysis } from '../../models/ai-assistant.model';
import { SnackbarService } from '../../../../core/services/snackbar.service';

type AiTab = 'chat' | 'initiative' | 'tasks' | 'analysis';

@Component({
  selector: 'app-ai-assistant',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, IconComponent, DropdownComponent],
  templateUrl: './ai-assistant.component.html',
  styleUrls: ['./ai-assistant.component.scss']
})
export class AiAssistantComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly ai = inject(AiAssistantService);
  private readonly initiativesApi = inject(InitiativeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly snackbar = inject(SnackbarService);

  activeTab: AiTab = 'chat';
  demoMode = false;
  loading = false;
  loadingLookups = true;
  errorMessage = '';
  chatAnswer = '';
  initiativePreviews: GeneratedInitiative[] = [];
  selectedInitiatives = new Set<number>();
  selectedTasks = new Set<number>();
  tasksPreview: GeneratedTasksPreview | null = null;
  criticalAnalysis: CriticalTasksAnalysis | null = null;
  riskAnalysis: RiskAnalysis | null = null;
  initiatives: Initiative[] = [];

  readonly chatForm = this.fb.nonNullable.group({
    message: ['', [Validators.required, Validators.maxLength(2000)]]
  });
  readonly initiativeForm = this.fb.nonNullable.group({
    prompt: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1000)]],
    count: [3, [Validators.required, Validators.min(1), Validators.max(4)]]
  });
  readonly tasksForm = this.fb.nonNullable.group({
    initiativeId: ['', Validators.required],
    prompt: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(1000)]]
  });
  readonly analysisForm = this.fb.nonNullable.group({ initiativeId: ['', Validators.required] });

  ngOnInit(): void {
    forkJoin({
      initiatives: this.initiativesApi.getInitiatives()
    }).pipe(
      finalize(() => this.loadingLookups = false),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: data => {
        this.initiatives = data.initiatives;
        this.applyRouteContext();
      },
      error: error => this.errorMessage = this.readError(error)
    });
  }

  private applyRouteContext(): void {
    const params = this.route.snapshot.queryParamMap;
    const tab = params.get('tab');
    if (tab === 'chat' || tab === 'initiative' || tab === 'tasks' || tab === 'analysis') this.activeTab = tab;
    const initiativeId = params.get('initiativeId');
    if (initiativeId) {
      this.tasksForm.controls.initiativeId.setValue(initiativeId);
      this.analysisForm.controls.initiativeId.setValue(initiativeId);
    }
  }

  selectTab(tab: AiTab): void {
    this.activeTab = tab;
    this.clearMessages();
  }

  sendChat(): void {
    if (!this.prepare(this.chatForm.invalid)) return;
    if (this.demoMode) {
      this.chatAnswer = 'Prioritize journey discovery and access provisioning first. They define the portal requirements and remove the biggest day-one blocker. Then build the employee portal, validate it with a pilot group, and complete the organization-wide rollout.';
      this.chatForm.reset({ message: '' });
      this.loading = false;
      return;
    }
    this.ai.chat(this.chatForm.getRawValue().message.trim()).pipe(
      finalize(() => this.loading = false), takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: value => {
        this.chatAnswer = value.answer;
        this.chatForm.reset({ message: '' });
      },
      error: e => this.fail(e)
    });
  }

  generateInitiative(): void {
    if (!this.prepare(this.initiativeForm.invalid)) return;
    if (this.demoMode) {
      this.applyDemoPreviews();
      this.initiativeForm.reset({ prompt: '', count: 3 });
      this.loading = false;
      return;
    }
    const value = this.initiativeForm.getRawValue();
    this.ai.generateInitiatives(
      value.prompt.trim(),
      value.count
    ).pipe(
      finalize(() => this.loading = false), takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: previews => {
        this.initiativePreviews = previews;
        this.selectedInitiatives = new Set(previews.map((_, index) => index));
        this.initiativeForm.reset({ prompt: '', count: 3 });
      },
      error: e => this.fail(e)
    });
  }

  saveInitiatives(): void {
    if (!this.selectedInitiatives.size || !this.prepare(false)) return;
    if (this.demoMode) {
      const count = this.selectedInitiatives.size;
      this.loading = false;
      this.snackbar.info(
        `${count} initiative${count === 1 ? '' : 's'} would be saved. No database changes were made.`,
        'Demo complete'
      );
      return;
    }
    const selected = [...this.selectedInitiatives]
      .sort((a, b) => a - b)
      .map(index => this.initiativePreviews[index]);
    this.ai.saveInitiatives(selected).pipe(
      finalize(() => this.loading = false), takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: result => {
        this.snackbar.success(
          `${result.createdInitiativesCount} selected initiative${result.createdInitiativesCount === 1 ? '' : 's'} saved successfully.`
        );
        this.initiativePreviews = [];
        this.selectedInitiatives.clear();
        this.reloadInitiatives();
      },
      error: e => this.fail(e)
    });
  }

  generateTasks(): void {
    if (!this.prepare(this.tasksForm.invalid)) return;
    if (this.demoMode) {
      this.applyDemoTasks();
      this.tasksForm.reset({ initiativeId: '', prompt: '' });
      this.loading = false;
      return;
    }
    const value = this.tasksForm.getRawValue();
    this.ai.generateTasks(value.initiativeId, value.prompt.trim()).pipe(
      finalize(() => this.loading = false), takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: preview => {
        this.tasksPreview = preview;
        this.selectedTasks = new Set(preview.tasks.map((_, index) => index));
        this.tasksForm.reset({ initiativeId: '', prompt: '' });
      },
      error: e => this.fail(e)
    });
  }

  saveTasks(): void {
    if (!this.tasksPreview || !this.selectedTasks.size || !this.prepare(false)) return;
    if (this.demoMode) {
      const count = this.selectedTasks.size;
      this.loading = false;
      this.snackbar.info(
        `${count} task${count === 1 ? '' : 's'} would be saved. No database changes were made.`,
        'Demo complete'
      );
      return;
    }
    const tasks = [...this.selectedTasks].sort((a, b) => a - b).map(index => this.tasksPreview!.tasks[index]);
    this.ai.saveTasks(this.tasksPreview.initiativeId, tasks).pipe(
      finalize(() => this.loading = false), takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        this.snackbar.success(`${tasks.length} selected task${tasks.length === 1 ? '' : 's'} saved successfully.`);
        this.tasksPreview = null;
        this.selectedTasks.clear();
      },
      error: e => this.fail(e)
    });
  }

  toggleInitiative(index: number): void { this.toggleSelection(this.selectedInitiatives, index); }
  toggleTask(index: number): void { this.toggleSelection(this.selectedTasks, index); }
  isInitiativeSelected(index: number): boolean { return this.selectedInitiatives.has(index); }
  isTaskSelected(index: number): boolean { return this.selectedTasks.has(index); }
  toggleAllInitiatives(): void {
    this.selectedInitiatives = this.selectedInitiatives.size === this.initiativePreviews.length
      ? new Set<number>() : new Set(this.initiativePreviews.map((_, index) => index));
  }
  toggleAllTasks(): void {
    const count = this.tasksPreview?.tasks.length ?? 0;
    this.selectedTasks = this.selectedTasks.size === count
      ? new Set<number>() : new Set(Array.from({ length: count }, (_, index) => index));
  }

  selectInitiative(form: 'tasks' | 'analysis', id: string): void {
    (form === 'tasks' ? this.tasksForm : this.analysisForm).controls.initiativeId.setValue(id);
  }
  initiativeName(id: string): string {
    if (this.demoMode && id) return 'Digital Employee Onboarding';
    return this.initiatives.find(item => item.id === id)?.name || 'Select initiative';
  }

  startDemo(): void {
    this.demoMode = true;
    this.activeTab = 'initiative';
    this.clearMessages();
    const initiativeId = this.initiatives[0]?.id || 'demo-initiative';
    this.initiativeForm.setValue({ prompt: 'Create a digital employee onboarding experience that reduces setup time and improves new-hire engagement.', count: 3 });
    this.tasksForm.setValue({ initiativeId, prompt: 'Break the onboarding initiative into discovery, implementation, testing, and rollout tasks.' });
    this.analysisForm.setValue({ initiativeId });
    this.chatForm.setValue({ message: 'What should we prioritize for the digital onboarding initiative?' });
    this.applyDemoPreviews(); this.applyDemoTasks(); this.applyDemoAnalysis(initiativeId);
  }

  returnToLive(): void {
    this.demoMode = false; this.clearMessages(); this.chatAnswer = '';
    this.initiativePreviews = []; this.tasksPreview = null;
    this.criticalAnalysis = null; this.riskAnalysis = null;
    this.selectedInitiatives.clear(); this.selectedTasks.clear();
  }

  analyze(kind: 'critical' | 'risks'): void {
    if (!this.prepare(this.analysisForm.invalid)) return;
    if (this.demoMode) {
      this.analysisForm.reset({ initiativeId: '' });
      this.loading = false;
      return;
    }
    const id = this.analysisForm.getRawValue().initiativeId;
    if (kind === 'critical') {
      this.ai.analyzeCriticalTasks(id).pipe(
        finalize(() => this.loading = false), takeUntilDestroyed(this.destroyRef)
      ).subscribe({
        next: result => {
          this.criticalAnalysis = result;
          this.analysisForm.reset({ initiativeId: '' });
        },
        error: e => this.fail(e)
      });
      return;
    }

    this.ai.analyzeRisks(id).pipe(
      finalize(() => this.loading = false), takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: result => {
        this.riskAnalysis = result;
        this.analysisForm.reset({ initiativeId: '' });
      },
      error: e => this.fail(e)
    });
  }

  private prepare(invalid: boolean): boolean {
    this.clearMessages();
    if (invalid) { this.errorMessage = 'Please complete all required fields correctly.'; return false; }
    this.loading = true;
    return true;
  }

  private fail(error: unknown): void { this.errorMessage = this.readError(error); }
  private readError(error: unknown): string { return error instanceof Error ? error.message : 'The request could not be completed. Make sure Ollama and the API are running.'; }
  private clearMessages(): void { this.errorMessage = ''; }
  private toggleSelection(selection: Set<number>, index: number): void {
    selection.has(index) ? selection.delete(index) : selection.add(index);
  }
  private applyDemoPreviews(): void {
    const tasks = this.demoTasks();
    this.initiativePreviews = [
      { name: 'Digital Employee Onboarding', description: 'A guided onboarding portal coordinating people, access, training, and first-week milestones.', startDate: '2026-08-10T00:00:00Z', endDate: '2026-10-30T00:00:00Z', color: '#4F46E5', icon: 'users-plus', tasks },
      { name: 'New-Hire Readiness Automation', description: 'Automate account provisioning, equipment requests, and readiness checks before each employee starts.', startDate: '2026-08-10T00:00:00Z', endDate: '2026-10-30T00:00:00Z', color: '#0891B2', icon: 'automation', tasks: tasks.slice(0, 3) },
      { name: 'First 90 Days Experience', description: 'Create measurable learning paths, manager check-ins, and engagement feedback for every new hire.', startDate: '2026-08-10T00:00:00Z', endDate: '2026-10-30T00:00:00Z', color: '#7C3AED', icon: 'route', tasks: tasks.slice(1) }
    ];
    this.selectedInitiatives = new Set([0]);
  }
  private applyDemoTasks(): void {
    this.tasksPreview = { initiativeId: this.tasksForm.controls.initiativeId.value || 'demo-initiative', initiativeName: 'Digital Employee Onboarding', tasks: this.demoTasks() };
    this.selectedTasks = new Set([0, 1, 2, 3]);
  }
  private demoTasks() {
    return [
      { name: 'Map the onboarding journey', description: 'Document stakeholders, handoffs, delays, and the target employee journey.', startDate: '2026-08-10T00:00:00Z', endDate: '2026-08-21T00:00:00Z', color: '#4F46E5', icon: 'route' },
      { name: 'Automate access provisioning', description: 'Connect HR requests with identity, email, and role-based application access.', startDate: '2026-08-24T00:00:00Z', endDate: '2026-09-18T00:00:00Z', color: '#0891B2', icon: 'key' },
      { name: 'Build the employee portal', description: 'Deliver checklists, learning content, contacts, and milestone tracking.', startDate: '2026-09-01T00:00:00Z', endDate: '2026-10-02T00:00:00Z', color: '#7C3AED', icon: 'layout-dashboard' },
      { name: 'Run pilot and rollout', description: 'Pilot with one department, resolve findings, train managers, and launch.', startDate: '2026-10-05T00:00:00Z', endDate: '2026-10-30T00:00:00Z', color: '#059669', icon: 'rocket' }
    ];
  }
  private applyDemoAnalysis(initiativeId: string): void {
    this.criticalAnalysis = { initiativeId, initiativeName: 'Digital Employee Onboarding', summary: 'Access automation and portal delivery are the most schedule-sensitive workstreams.', criticalTasks: [{ taskId: 'demo-task-2', taskName: 'Automate access provisioning', criticalityScore: 86, criticalityLevel: 'Critical', reason: 'It depends on multiple systems and blocks a complete day-one experience.', recommendation: 'Confirm integration owners early and test every connector independently.' }] };
    this.riskAnalysis = { initiativeId, initiativeName: 'Digital Employee Onboarding', summary: 'The main risks are integration delays and low manager adoption.', risks: [{ title: 'Identity integration delay', description: 'Provisioning relies on external identity and application owners.', probability: 'Medium', impact: 'New hires may begin without required access.', severity: 'High', affectedTasks: ['demo-task-2'], recommendation: 'Agree on API contracts and provide a manual fallback.' }] };
  }
  private reloadInitiatives(): void {
    this.initiativesApi.getInitiatives().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: values => this.initiatives = values });
  }
}
