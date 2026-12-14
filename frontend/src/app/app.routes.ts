import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { DashboardShellComponent } from './layouts/dashboard-shell/dashboard-shell.component';
import { DashboardPageComponent } from './features/dashboard/pages/dashboard-page/dashboard-page.component';
import { adminGuard } from './core/guards/admin.guard';
import { aiAccessGuard } from './core/guards/ai-access.guard';

export const routes: Routes = [
  {
    path: 'privacy',
    loadComponent: () => import('./features/privacy/privacy.component').then(m => m.PrivacyComponent),
    title: 'Privacy Policy | ORQIST'
  },
  {
    path: 'auth',
    loadChildren: () =>
      import('./features/auth/auth.routes').then(m => m.AUTH_ROUTES)
  },
  {
    path: '',
    component: DashboardShellComponent,
    canActivate: [authGuard],
    children: [
      { path: 'home', component: DashboardPageComponent, title: 'Workspace Home | ORQIST' },
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/pages/operations-dashboard/operations-dashboard.component').then(m => m.OperationsDashboardComponent), title: 'Operations Dashboard | ORQIST' },
      { path: 'initiatives', loadChildren: () => import('./features/initiatives/initiatives.routes').then(m => m.INITIATIVES_ROUTES), title: 'Initiatives | ORQIST' },
      { path: 'tasks', loadChildren: () => import('./features/tasks/tasks.routes').then(m => m.TASKS_ROUTES), title: 'Tasks | ORQIST' },
      { path: 'statuses', canActivate: [adminGuard], loadChildren: () => import('./features/statuses/statuses.routes').then(m => m.STATUSES_ROUTES), title: 'Statuses' },
      { path: 'dependency-types', canActivate: [adminGuard], loadChildren: () => import('./features/dependency-types/dependency-types.routes').then(m => m.DEPENDENCY_TYPES_ROUTES), title: 'Dependency Types' },
      { path: 'users', canActivate: [adminGuard], loadChildren: () => import('./features/users/users.routes').then(m => m.USERS_ROUTES), title: 'Users' },
      { path: 'ai', canActivate: [aiAccessGuard], loadChildren: () => import('./features/ai-assistant/ai-assistant.routes').then(m => m.AI_ASSISTANT_ROUTES), title: 'ORQIST Assistant' },
      { path: 'profile', loadComponent: () => import('./features/profile/profile.component').then(m => m.ProfileComponent), title: 'My Profile' },
      { path: 'access-denied', loadComponent: () => import('./features/access-denied/access-denied.component').then(m => m.AccessDeniedComponent), title: 'Access Denied' },
      { path: '', pathMatch: 'full', redirectTo: 'home' },
    ]
  },
  { path: '**', redirectTo: 'home' }
];
