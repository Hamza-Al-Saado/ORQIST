import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';

export const aiAccessGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.canAccessAi()
    ? true
    : router.createUrlTree(['/access-denied'], { queryParams: { from: state.url } });
};
