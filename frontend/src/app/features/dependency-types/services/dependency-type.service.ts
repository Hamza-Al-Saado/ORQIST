import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiService } from '../../../core/services/api.service';
import {
    CreateDependencyTypeRequest,
    DependencyType,
    UpdateDependencyTypeRequest
} from '../models/dependency-type.model';

@Injectable({ providedIn: 'root' })
export class DependencyTypeService {
    private readonly api = inject(ApiService);
    private readonly endpoint = 'DependencyTypes';

    getDependencyTypes(): Observable<DependencyType[]> {
        return this.api.get<DependencyType[]>(this.endpoint);
    }

    createDependencyType(payload: CreateDependencyTypeRequest): Observable<DependencyType> {
        return this.api.post<DependencyType>(this.endpoint, payload);
    }

    updateDependencyType(id: string, payload: UpdateDependencyTypeRequest): Observable<DependencyType> {
        return this.api.put<DependencyType>(`${this.endpoint}/${id}`, payload);
    }

    deleteDependencyType(id: string): Observable<void> {
        return this.api.delete<void>(`${this.endpoint}/${id}`);
    }
}
