import { Routes } from '@angular/router';
import { UsersComponent } from './pages/users/users.component';

export const USERS_ROUTES: Routes = [
    {
        path: '',
        component: UsersComponent,
        title: 'Users'
    }
];
