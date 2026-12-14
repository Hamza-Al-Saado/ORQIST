import { Routes } from '@angular/router';
import { StatusesComponent } from './pages/statuses/statuses.component';

export const STATUSES_ROUTES: Routes = [
    {
        path: '',
        component: StatusesComponent,
        title: 'Statuses'
    }
];
