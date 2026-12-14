import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { catchError, throwError, Observable } from 'rxjs';
import { environment } from '../../../environments/environments';
import { getApiErrorMessage } from '../utils/api-error-message';

@Injectable({ providedIn: 'root' })
export class ApiService {
    private http = inject(HttpClient);

    private baseUrl = environment.apiUrl;

    // 🔷 GET
    get<T>(url: string, params?: Record<string, any>): Observable<T> {
        return this.http.get<T>(this.buildUrl(url), {
            params: this.buildParams(params)
        }).pipe(
            catchError(this.handleError)
        );
    }

    // 🔷 POST
    post<T>(url: string, body: any, params?: Record<string, any>): Observable<T> {
        return this.http.post<T>(this.buildUrl(url), body, {
            params: this.buildParams(params)
        }).pipe(
            catchError(this.handleError)
        );
    }

    // 🔷 PUT
    put<T>(url: string, body: any): Observable<T> {
        return this.http.put<T>(this.buildUrl(url), body).pipe(
            catchError(this.handleError)
        );
    }

    patch<T>(url: string, body: any): Observable<T> {
        return this.http.patch<T>(this.buildUrl(url), body).pipe(
            catchError(this.handleError)
        );
    }

    // 🔷 DELETE
    delete<T>(url: string): Observable<T> {
        return this.http.delete<T>(this.buildUrl(url)).pipe(
            catchError(this.handleError)
        );
    }

    // 🔷 UPLOAD IMAGE / FILE
    upload<T>(url: string, file: File, extraData?: Record<string, any>): Observable<T> {
        const formData = new FormData();
        formData.append('file', file);
        if (extraData) {
            Object.keys(extraData).forEach(key => {
                formData.append(key, extraData[key]);
            });
        }

        return this.http.post<T>(this.buildUrl(url), formData).pipe(
            catchError(this.handleError)
        );
    }

    // 🔷 BUILD URL
    private buildUrl(url: string): string {
        return `${this.baseUrl}/${url}`;
    }

    // 🔷 BUILD QUERY PARAMS (Filters)
    private buildParams(params?: Record<string, any>): HttpParams {
        let httpParams = new HttpParams();

        if (!params) return httpParams;

        Object.keys(params).forEach(key => {
            const value = params[key];

            if (value === null || value === undefined) return;

            if (Array.isArray(value)) {
                value.forEach(v => {
                    httpParams = httpParams.append(key, v);
                });
            } else {
                httpParams = httpParams.append(key, value);
            }
        });

        return httpParams;
    }

    // 🔷 ERROR HANDLER  
    private handleError(error: HttpErrorResponse) {
        return throwError(() => new Error(getApiErrorMessage(error)));
    }
}
