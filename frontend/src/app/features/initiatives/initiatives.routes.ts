import { Routes } from "@angular/router";
import { InitiativesComponent } from "./pages/initiatives/initiatives.component";
import { InitiativeDetailsComponent } from './pages/initiative-details/initiative-details.component';

export const INITIATIVES_ROUTES: Routes = [
    {
        path: '',
        component: InitiativesComponent
    },
    { path: ':id', component: InitiativeDetailsComponent, title: 'Initiative Details | ORQIST' }
];
