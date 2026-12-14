import { inject, Injectable, signal, computed } from '@angular/core';
import { catchError, Observable, of, tap } from 'rxjs';

import { ApiService } from './api.service';
import { AuthResponse, LoginRequest, RegisterRequest } from '../../features/auth/models/auth.models';
import { AppUser } from '../../features/users/models/user.model';

interface JwtPayload {
  sub?: string;
  email?: string;
  role?: string | string[];
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'?: string | string[];
  exp?: number;
  ai_access?: string | boolean;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'access_token';
  private readonly REFRESH_TOKEN_KEY = 'refresh_token';
  private api = inject(ApiService);

  // 🔷 state
  private _token = signal<string | null>(this.getStoredToken());
  private _currentProfile = signal<AppUser | null>(null);
  readonly currentProfile = this._currentProfile.asReadonly();

  isAuthenticated = computed(() => {
    const token = this._token();
    return !!token && !this.isTokenExpired(token);
  });

  user = computed(() => {
    const token = this._token();
    return token ? this.decodeToken(token) : null;
  });

  roles = computed(() => {
    const payload = this.user();
    const role = payload?.role ?? payload?.['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
    if (!role) return [];
    return Array.isArray(role) ? role : [role];
  });

  isAdmin = computed(() => this.roles().some(role => role.toLowerCase() === 'admin'));
  canAccessAi = computed(() => {
    const value = this.user()?.ai_access;
    return this.isAdmin() || value === true || value === 'true';
  });

  // 🔷 Public API

  getToken(): string | null {
    return this._token();
  }

  setSession(accessToken: string, refreshToken?: string) {
    localStorage.setItem(this.TOKEN_KEY, accessToken);
    this._token.set(accessToken);

    if (refreshToken) {
      localStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
    }
  }

  // Register
  register(data: RegisterRequest): Observable<void> {
    return this.api.post<void>('Clients/register', data);
  }

  // Login
  login(data: LoginRequest): Observable<AuthResponse> {

  return this.api
    .post<AuthResponse>('Auth/login', data)
    .pipe(
      // On successful login, store the tokens
      tap((response) => {
        this.setSession(
          response.accessToken,
          response.refreshToken
        );

      }));
}

  forgotPassword(email: string): Observable<{ message: string }> {
    return this.api.post<{ message: string }>('Auth/forgot-password', { email });
  }

  verifyResetCode(email: string, code: string): Observable<{ resetToken: string }> {
    return this.api.post<{ resetToken: string }>('Auth/verify-reset-code', { email, code });
  }

  resetPassword(email: string, resetToken: string, newPassword: string): Observable<{ message: string }> {
    return this.api.post<{ message: string }>('Auth/reset-password', { email, resetToken, newPassword });
  }

  // Logout
  logout() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);

    this._token.set(null);
    this._currentProfile.set(null);
  }

  loadCurrentProfile(): Observable<AppUser | null> {
    const userId = this.getUserId();
    if (!userId) return of(null);
    if (this._currentProfile()?.id === userId) return of(this._currentProfile());

    return this.api.get<AppUser>('Users/profile').pipe(
      tap(profile => this._currentProfile.set(profile)),
      catchError(() => of(null))
    );
  }

  get displayName(): string {
    return this._currentProfile()?.name || this.getUserEmail()?.split('@')[0] || 'User';
  }

  get displayRole(): string {
    return this._currentProfile()?.roleName || this.getUserRoles()[0] || 'Member';
  }

  hasValidToken(): boolean {
    const token = this._token();
    return !!token && !this.isTokenExpired(token);
  }

  getUserRoles(): string[] {
    return this.roles();
  }

  // 🔷 Helpers

  private getStoredToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  private decodeToken(token: string): JwtPayload | null {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload;
    } catch {
      return null;
    }
  }

  private isTokenExpired(token: string): boolean {
    const payload = this.decodeToken(token);
    if (!payload?.exp) return true;

    const now = Math.floor(Date.now() / 1000);
    return payload.exp < now;
  }

  getUserId(): string | null {
    return this.user()?.sub ?? null;
  }

  getUserEmail(): string | null {
    return this.user()?.email ?? null;
  }
}
