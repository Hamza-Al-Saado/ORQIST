import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiService } from '../../../core/services/api.service';
import { CreateTaskCommentRequest, TaskComment } from '../models/task-comment.model';

@Injectable({ providedIn: 'root' })
export class TaskCommentService {
    private readonly api = inject(ApiService);
    private readonly endpoint = 'Comments';

    getComments(): Observable<TaskComment[]> {
        return this.api.get<TaskComment[]>(this.endpoint);
    }

    createComment(payload: CreateTaskCommentRequest): Observable<TaskComment> {
        return this.api.post<TaskComment>(this.endpoint, payload);
    }

    updateComment(id: string, payload: CreateTaskCommentRequest): Observable<TaskComment> {
        return this.api.put<TaskComment | { data?: TaskComment; Data?: TaskComment }>(`${this.endpoint}/${id}`, payload)
            .pipe(map(response => ('data' in response || 'Data' in response)
                ? (response.data ?? response.Data)!
                : response as TaskComment));
    }

    deleteComment(id: string): Observable<void> {
        return this.api.delete<void>(`${this.endpoint}/${id}`);
    }
}
