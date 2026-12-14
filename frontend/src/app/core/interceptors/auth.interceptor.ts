import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const auth = inject(AuthService);
    const router = inject(Router);

    const token = auth.getToken();

    const publicEndpoints = [
      '/Auth/login',
      '/Auth/register'
    ];

    const isAuthRequest = publicEndpoints.some(endpoint =>
      req.url.includes(endpoint)
    );

    let authReq = req;

    if (token && !isAuthRequest) {
        authReq = req.clone({
            setHeaders: {
                Authorization: `Bearer ${token}`
            }
        });
    }

    return next(authReq).pipe(
        catchError((error: HttpErrorResponse) => {

            if (error.status === 401) {
                auth.logout();

                router.navigate(['/auth/login']);
            }

            return throwError(() => error);
        })
    );

    // TODO:
    // Add refresh token flow before logout
};