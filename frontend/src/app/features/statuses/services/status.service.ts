import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiService } from '../../../core/services/api.service';
import { CreateStatusRequest, TaskStatus, UpdateStatusRequest } from '../models/status.model';

@Injectable({ providedIn: 'root' })
export class StatusService {
    private readonly api = inject(ApiService);
    private readonly endpoint = 'Statuses';

    getStatuses(): Observable<TaskStatus[]> {
        return this.api.get<TaskStatus[]>(this.endpoint);
    }

    createStatus(payload: CreateStatusRequest): Observable<TaskStatus> {
        return this.api.post<TaskStatus>(this.endpoint, payload);
    }

    updateStatus(id: string, payload: UpdateStatusRequest): Observable<TaskStatus> {
        return this.api.put<TaskStatus>(`${this.endpoint}/${id}`, payload);
    }

    deleteStatus(id: string): Observable<void> {
        return this.api.delete<void>(`${this.endpoint}/${id}`);
    }
}
