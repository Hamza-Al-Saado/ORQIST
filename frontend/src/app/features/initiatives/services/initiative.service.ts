import { inject, Injectable } from '@angular/core';
import { forkJoin, Observable, of } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';

import { ApiService } from '../../../core/services/api.service';
import { Initiative, InitiativeSaveResponse } from '../models/initiatives.model';

export interface InitiativeFilters {
    assignedToId?: string;
    statusId?: string;
    search?: string;
}

export interface InitiativePage {
    items: Initiative[];
    pageNumber: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
}

@Injectable({ providedIn: 'root' })
export class InitiativeService {
    private readonly api = inject(ApiService);
    private readonly endpoint = 'Initiatives';

    getInitiatives(filters: InitiativeFilters = {}): Observable<Initiative[]> {
        return this.api.get<InitiativePage>(this.endpoint, { ...filters, pageNumber: 1, pageSize: 100 })
            .pipe(switchMap(first => {
                if (first.totalPages <= 1) return of(first.items.map(item => this.normalizeInitiative(item)));
                const remaining = Array.from({ length: first.totalPages - 1 }, (_, index) =>
                    this.api.get<InitiativePage>(this.endpoint, { ...filters, pageNumber: index + 2, pageSize: 100 }));
                return forkJoin(remaining).pipe(map(pages =>
                    [first, ...pages].flatMap(page => page.items).map(item => this.normalizeInitiative(item))
                ));
            }));
    }

    getInitiative(id: string): Observable<Initiative> {
        return this.api.get<Initiative>(`${this.endpoint}/${id}`)
            .pipe(map(item => this.normalizeInitiative(item)));
    }

    createInitiative(payload: FormData): Observable<Initiative> {
        return this.api.post<Initiative>(this.endpoint, payload)
            .pipe(map(item => this.normalizeInitiative(item)));
    }

    updateInitiative(id: string, payload: FormData): Observable<Initiative> {
        return this.api.put<Initiative | InitiativeSaveResponse>(`${this.endpoint}/${id}`, payload)
            .pipe(map(response => this.normalizeInitiative(this.unwrapInitiativeResponse(response))));
    }

    deleteInitiative(id: string): Observable<void> {
        return this.api.delete<void>(`${this.endpoint}/${id}`);
    }

    private unwrapInitiativeResponse(response: Initiative | InitiativeSaveResponse): Initiative {
        return ('data' in response || 'Data' in response)
            ? (response.data ?? response.Data)!
            : response as Initiative;
    }

    getInitiativesPage(filters: InitiativeFilters, pageNumber: number, pageSize: number): Observable<InitiativePage> {
        return this.api.get<InitiativePage>(this.endpoint, { ...filters, pageNumber, pageSize })
            .pipe(map(page => ({ ...page, items: page.items.map(item => this.normalizeInitiative(item)) })));
    }

    private normalizeInitiative(initiative: Initiative): Initiative {
        return {
            ...initiative,
            assignedToId: initiative.assignedToId ?? initiative.assignedTo ?? null
        };
    }
}
