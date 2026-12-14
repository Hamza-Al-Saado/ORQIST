import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { SnackbarService } from '../services/snackbar.service';
import { getApiErrorMessage } from '../utils/api-error-message';

export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const snackbar = inject(SnackbarService);
  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      snackbar.error(getApiErrorMessage(error), error.status ? `Error ${error.status}` : 'Connection failed');
      return throwError(() => error);
    })
  );
};
