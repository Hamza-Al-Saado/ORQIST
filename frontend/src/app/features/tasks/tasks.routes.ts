import { Routes } from '@angular/router';
import { TasksComponent } from './pages/tasks/tasks.component';
import { TaskDetailsComponent } from './pages/task-details/task-details.component';

export const TASKS_ROUTES: Routes = [
    {
        path: '',
        component: TasksComponent,
        title: 'Tasks'
    },
    { path: ':id', component: TaskDetailsComponent, title: 'Task Details | ORQIST' }
];
