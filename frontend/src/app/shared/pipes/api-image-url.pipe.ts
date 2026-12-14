import { HttpClient } from '@angular/common/http';
import { Pipe, PipeTransform, inject } from '@angular/core';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';

import { environment } from '../../../environments/environments';

@Pipe({
    name: 'apiImageUrl',
    standalone: true
})
export class ApiImageUrlPipe implements PipeTransform {
    private readonly http = inject(HttpClient);
    private readonly cache = new Map<string, Observable<string>>();

    transform(value: string | null | undefined): Observable<string> {
        if (!value) {
            return of('');
        }

        if (value.startsWith('blob:') || value.startsWith('data:')) {
            return of(value);
        }

        const requestUrl = this.toApiUrl(value);
        const cached = this.cache.get(requestUrl);
        if (cached) {
            return cached;
        }

        const image$ = this.http.get(requestUrl, { responseType: 'blob' }).pipe(
            map(blob => URL.createObjectURL(blob)),
            catchError(() => {
                // Do not keep a failed request forever; the file may become available
                // after an upload or a short API restart.
                this.cache.delete(requestUrl);
                return of('');
            }),
            shareReplay({ bufferSize: 1, refCount: false })
        );

        this.cache.set(requestUrl, image$);
        return image$;
    }

    private toApiUrl(value: string): string {
        if (/^https?:\/\//i.test(value)) {
            return value;
        }

        const baseUrl = environment.apiUrl.replace(/\/+$/, '');
        const apiOrigin = baseUrl.replace(/\/api$/i, '');
        const normalizedValue = value.startsWith('/') ? value : `/${value}`;

        if (normalizedValue.toLowerCase().startsWith('/api/')) {
            return `${apiOrigin}${normalizedValue}`;
        }

        return `${baseUrl}${normalizedValue}`;
    }
}
