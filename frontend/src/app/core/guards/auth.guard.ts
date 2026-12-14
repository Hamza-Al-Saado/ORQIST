import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

// Guard to protect routes that require authentication
export const authGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot
): boolean | UrlTree => {

  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.hasValidToken()) {
    return router.createUrlTree(['/auth/login'], {
      queryParams: { returnUrl: state.url }
    });
  }

  const requiredRoles = route.data?.['roles'] as string[] | undefined;

  if (requiredRoles && requiredRoles.length > 0) {
    const userRoles = auth.getUserRoles(); 

    const hasAccess = requiredRoles.some(role => userRoles.includes(role));

    if (!hasAccess) {
      return router.createUrlTree(['/home']);
    }
  }

  return true;
};
