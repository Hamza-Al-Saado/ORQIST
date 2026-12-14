import { Routes } from '@angular/router';
import { DependencyTypesComponent } from './pages/dependency-types/dependency-types.component';

export const DEPENDENCY_TYPES_ROUTES: Routes = [
    {
        path: '',
        component: DependencyTypesComponent,
        title: 'Dependency Types'
    }
];
