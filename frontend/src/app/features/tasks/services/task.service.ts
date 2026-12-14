import { inject, Injectable } from '@angular/core';
import { forkJoin, Observable, of } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';

import { ApiService } from '../../../core/services/api.service';
import { Task, TaskBoardColumn, TaskSaveResponse } from '../models/task.model';

export interface TaskFilters {
    assignedToId?: string;
    statusId?: string;
    initiativeId?: string;
    search?: string;
}

export interface TaskPage {
    items: Task[];
    pageNumber: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
    private readonly api = inject(ApiService);
    private readonly endpoint = 'Tasks';

    getTasks(filters: TaskFilters = {}): Observable<Task[]> {
        return this.api.get<TaskPage>(this.endpoint, { ...filters, pageNumber: 1, pageSize: 100 })
            .pipe(switchMap(first => {
                if (first.totalPages <= 1) return of(first.items);
                const remaining = Array.from({ length: first.totalPages - 1 }, (_, index) =>
                    this.api.get<TaskPage>(this.endpoint, { ...filters, pageNumber: index + 2, pageSize: 100 }));
                return forkJoin(remaining).pipe(
                    map(pages => [first, ...pages].flatMap(page => page.items))
                );
            }));
    }

    getTasksPage(filters: TaskFilters, pageNumber: number, pageSize: number): Observable<TaskPage> {
        return this.api.get<TaskPage>(this.endpoint, { ...filters, pageNumber, pageSize });
    }

    getTask(id: string): Observable<Task> {
        return this.api.get<Task>(`${this.endpoint}/${id}`);
    }

    getTaskBoard(): Observable<TaskBoardColumn[]> {
        return this.api.get<TaskBoardColumn[]>(`${this.endpoint}/board`);
    }

    createTask(payload: FormData): Observable<Task> {
        return this.api.post<Task>(this.endpoint, payload);
    }

    updateTask(id: string, payload: FormData): Observable<Task> {
        return this.api.put<Task | TaskSaveResponse>(`${this.endpoint}/${id}`, payload)
            .pipe(map(response => this.unwrapTaskResponse(response)));
    }

    updateTaskStatus(id: string, statusId: string | null): Observable<Task> {
        return this.api.patch<Task | TaskSaveResponse>(`${this.endpoint}/${id}/status`, { statusId })
            .pipe(map(response => this.unwrapTaskResponse(response)));
    }

    deleteTask(id: string): Observable<void> {
        return this.api.delete<void>(`${this.endpoint}/${id}`);
    }

    private unwrapTaskResponse(response: Task | TaskSaveResponse): Task {
        return ('data' in response || 'Data' in response)
            ? (response.data ?? response.Data)!
            : response as Task;
    }
}
