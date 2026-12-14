import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of } from 'rxjs';

import { ApiService } from '../../core/services/api.service';
import { LookupItem, LookupResponse, StyleOptions, TaskStyleOptions } from '../models/lookup.model';

type LookupEndpoint =
    | 'status'
    | 'initiatives'
    | 'users'
    | 'roles'
    | 'Images'
    | 'task-style-options'
    | 'initiative-style-options'
    | 'dependencyTypes'
 
@Injectable({ providedIn: 'root' })
export class LookupService {
    private readonly api = inject(ApiService);
    private readonly endpoint = 'Lookups';

    getStatuses(): Observable<LookupItem[]> {
        return this.getLookup('status');
    }

    getInitiatives(): Observable<LookupItem[]> {
        return this.getLookup('initiatives');
    }

    getUsers(): Observable<LookupItem[]> {
        return this.getLookup('users');
    }

    getRoles(): Observable<LookupItem[]> {
        return this.getLookup('roles');
    }

    getDependencyTypes(): Observable<LookupItem[]> {
        return this.getLookup('dependencyTypes');
    }

    getImages(): Observable<LookupItem[]> {
        return this.getLookup('Images');
    }

    getTaskStyleOptions(): Observable<StyleOptions> {
        return this.getStyleOptions('task-style-options', this.defaultTaskColors, this.defaultTaskIcons);
    }

    getInitiativeStyleOptions(): Observable<StyleOptions> {
        return this.getStyleOptions('initiative-style-options', this.defaultInitiativeColors, this.defaultInitiativeIcons);
    }

    // getStatusColors(): Observable<LookupItem[]> {
    //     return this.getLookup('StatusColors');
    // }

    private getLookup<T extends LookupItem = LookupItem>(lookup: LookupEndpoint): Observable<T[]> {
        return this.api
            .get<T[] | LookupResponse<T>>(`${this.endpoint}/${lookup}`)
            .pipe(map(response => this.unwrapLookupResponse(response)));
    }

    private unwrapLookupResponse<T extends LookupItem>(response: T[] | LookupResponse<T>): T[] {
        if (Array.isArray(response)) {
            return response;
        }

        return response.data ?? response.Data ?? response.items ?? response.Items ?? response.result ?? response.Result ?? [];
    }

    private getStyleOptions(
        lookup: LookupEndpoint,
        fallbackColors: LookupItem[],
        fallbackIcons: LookupItem[]
    ): Observable<StyleOptions> {
        return this.api
            .get<TaskStyleOptions>(`${this.endpoint}/${lookup}`)
            .pipe(map(response => ({
                colors: response.colors ?? response.Colors ?? [],
                icons: response.icons ?? response.Icons ?? []
            })),
            catchError(() => of({
                colors: fallbackColors,
                icons: fallbackIcons
            })));
    }

    private readonly defaultTaskColors: LookupItem[] = [
        { id: '#2563EB', name: 'Blue', key: '#2563EB', value: 'Blue' },
        { id: '#16A34A', name: 'Green', key: '#16A34A', value: 'Green' },
        { id: '#F59E0B', name: 'Amber', key: '#F59E0B', value: 'Amber' },
        { id: '#DC2626', name: 'Red', key: '#DC2626', value: 'Red' },
        { id: '#7C3AED', name: 'Violet', key: '#7C3AED', value: 'Violet' },
        { id: '#0F766E', name: 'Teal', key: '#0F766E', value: 'Teal' }
    ];

    private readonly defaultTaskIcons: LookupItem[] = [
        { id: 'ti ti-checklist', name: 'Checklist', key: 'ti ti-checklist', value: 'Checklist' },
        { id: 'ti ti-clipboard-list', name: 'Clipboard', key: 'ti ti-clipboard-list', value: 'Clipboard' },
        { id: 'ti ti-calendar-event', name: 'Calendar', key: 'ti ti-calendar-event', value: 'Calendar' },
        { id: 'ti ti-flag', name: 'Flag', key: 'ti ti-flag', value: 'Flag' },
        { id: 'ti ti-target-arrow', name: 'Target', key: 'ti ti-target-arrow', value: 'Target' },
        { id: 'ti ti-bolt', name: 'Bolt', key: 'ti ti-bolt', value: 'Bolt' }
    ];

    private readonly defaultInitiativeColors: LookupItem[] = [
        { id: '#2563EB', name: 'Blue', key: '#2563EB', value: 'Blue' },
        { id: '#059669', name: 'Emerald', key: '#059669', value: 'Emerald' },
        { id: '#D97706', name: 'Amber', key: '#D97706', value: 'Amber' },
        { id: '#7C3AED', name: 'Violet', key: '#7C3AED', value: 'Violet' },
        { id: '#0891B2', name: 'Cyan', key: '#0891B2', value: 'Cyan' },
        { id: '#BE123C', name: 'Rose', key: '#BE123C', value: 'Rose' }
    ];

    private readonly defaultInitiativeIcons: LookupItem[] = [
        { id: 'ti ti-rocket', name: 'Rocket', key: 'ti ti-rocket', value: 'Rocket' },
        { id: 'ti ti-bulb', name: 'Idea', key: 'ti ti-bulb', value: 'Idea' },
        { id: 'ti ti-target-arrow', name: 'Target', key: 'ti ti-target-arrow', value: 'Target' },
        { id: 'ti ti-chart-line', name: 'Growth', key: 'ti ti-chart-line', value: 'Growth' },
        { id: 'ti ti-briefcase', name: 'Portfolio', key: 'ti ti-briefcase', value: 'Portfolio' },
        { id: 'ti ti-sparkles', name: 'Sparkles', key: 'ti ti-sparkles', value: 'Sparkles' }
    ];
}
