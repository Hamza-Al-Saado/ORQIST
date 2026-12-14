import { Routes } from '@angular/router';
import { LoginPageComponent } from './pages/login-page/login-page.component';
import { RegisterComponent } from './pages/register/register.component';
import { AuthLayoutComponent } from '../../layouts/auth-layout/auth-layout.component';
import { guestGuard } from '../../core/guards/guest.guard';
import { ForgotPasswordComponent } from './pages/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './pages/reset-password/reset-password.component';

export const AUTH_ROUTES: Routes = [
    {
        path: '',
        component: AuthLayoutComponent,
        children: [
            { path: 'login', component: LoginPageComponent, canActivate: [guestGuard], title: 'Sign In | ORQIST' },
            { path: 'register', component: RegisterComponent, canActivate: [guestGuard], title: 'Create Workspace | ORQIST' },
            { path: 'forgot-password', component: ForgotPasswordComponent, canActivate: [guestGuard], title: 'Forgot Password | ORQIST' },
            { path: 'reset-password', component: ResetPasswordComponent, canActivate: [guestGuard], title: 'Reset Password | ORQIST' },

            { path: '', redirectTo: 'login', pathMatch: 'full' }
        ]
    }
];
