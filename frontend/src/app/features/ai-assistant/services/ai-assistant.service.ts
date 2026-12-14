import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiService } from '../../../core/services/api.service';
import {
  AiChatResponse,
  CriticalTasksAnalysis,
  GeneratedInitiative,
  GeneratedTask,
  GeneratedTasksPreview,
  RiskAnalysis,
  SaveAiBatchResponse,
  SaveAiResponse
} from '../models/ai-assistant.model';

@Injectable({ providedIn: 'root' })
export class AiAssistantService {
  private readonly api = inject(ApiService);
  private readonly endpoint = 'ai';

  chat(message: string): Observable<AiChatResponse> {
    return this.api.post<AiChatResponse>(`${this.endpoint}/chat`, { message });
  }

  generateInitiative(prompt: string, statusId: string, assignedToId: string): Observable<GeneratedInitiative> {
    return this.api.post<GeneratedInitiative>(`${this.endpoint}/generate-initiative`, {
      prompt, statusId, assignedToId
    });
  }

  generateInitiatives(prompt: string, count: number): Observable<GeneratedInitiative[]> {
    return this.api.post<GeneratedInitiative[]>(`${this.endpoint}/generate-initiatives`, {
      prompt, count
    });
  }

  saveInitiative(preview: GeneratedInitiative): Observable<SaveAiResponse> {
    return this.api.post<SaveAiResponse>(`${this.endpoint}/save-generated-initiative`, {
      ...preview
    });
  }

  saveInitiatives(previews: GeneratedInitiative[]): Observable<SaveAiBatchResponse> {
    return this.api.post<SaveAiBatchResponse>(`${this.endpoint}/save-generated-initiatives`, {
      initiatives: previews
    });
  }

  generateTasks(initiativeId: string, prompt: string): Observable<GeneratedTasksPreview> {
    return this.api.post<GeneratedTasksPreview>(`${this.endpoint}/generate-tasks-for-initiative`, {
      initiativeId, prompt
    });
  }

  saveTasks(initiativeId: string, tasks: GeneratedTask[]): Observable<SaveAiResponse> {
    return this.api.post<SaveAiResponse>(`${this.endpoint}/save-generated-tasks`, {
      initiativeId, tasks
    });
  }

  analyzeCriticalTasks(initiativeId: string): Observable<CriticalTasksAnalysis> {
    return this.api.post<CriticalTasksAnalysis>(`${this.endpoint}/analyze-critical-tasks`, { initiativeId });
  }

  analyzeRisks(initiativeId: string): Observable<RiskAnalysis> {
    return this.api.post<RiskAnalysis>(`${this.endpoint}/analyze-risks`, { initiativeId });
  }
}
