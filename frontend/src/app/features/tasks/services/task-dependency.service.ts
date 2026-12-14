import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { CreateTaskDependencyRequest, TaskDependency } from '../models/task-dependency.model';

@Injectable({ providedIn: 'root' })
export class TaskDependencyService {
  private readonly api = inject(ApiService);
  private readonly endpoint = 'TaskDependencies';

  getAll(): Observable<TaskDependency[]> { return this.api.get<TaskDependency[]>(this.endpoint); }
  create(request: CreateTaskDependencyRequest): Observable<TaskDependency> {
    return this.api.post<TaskDependency>(this.endpoint, request);
  }
  delete(id: string): Observable<void> { return this.api.delete<void>(`${this.endpoint}/${id}`); }
}
