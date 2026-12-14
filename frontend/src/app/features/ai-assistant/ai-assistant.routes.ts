import { Routes } from '@angular/router';

import { AiAssistantComponent } from './pages/ai-assistant/ai-assistant.component';

export const AI_ASSISTANT_ROUTES: Routes = [
    {
        path: '',
        component: AiAssistantComponent,
        title: 'ORQIST Assistant'
    }
];
