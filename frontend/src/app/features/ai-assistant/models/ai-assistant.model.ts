export interface AiChatResponse { answer: string; }

export interface GeneratedTask {
  name: string;
  description: string | null;
  startDate: string;
  endDate: string | null;
  color: string;
  icon: string;
}

export interface GeneratedInitiative extends GeneratedTask {
  tasks: GeneratedTask[];
}

export interface GeneratedTasksPreview {
  initiativeId: string;
  initiativeName: string;
  tasks: GeneratedTask[];
}

export interface SaveAiResponse {
  initiativeId: string;
  createdTasksCount: number;
  message: string;
}

export interface SaveAiBatchResponse {
  initiativeIds: string[];
  createdInitiativesCount: number;
  createdTasksCount: number;
  message: string;
}

export interface CriticalTask {
  taskId: string;
  taskName: string;
  criticalityScore: number;
  criticalityLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  reason: string;
  recommendation: string;
}

export interface CriticalTasksAnalysis {
  initiativeId: string;
  initiativeName: string;
  summary: string;
  criticalTasks: CriticalTask[];
}

export interface RiskAnalysisItem {
  title: string;
  description: string;
  probability: 'Low' | 'Medium' | 'High';
  impact: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  affectedTasks: string[];
  recommendation: string;
}

export interface RiskAnalysis {
  initiativeId: string;
  initiativeName: string;
  summary: string;
  risks: RiskAnalysisItem[];
}
