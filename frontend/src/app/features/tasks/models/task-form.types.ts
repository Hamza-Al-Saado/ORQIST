import { FormControl } from '@angular/forms';

export type TaskFormControls = {
    name: FormControl<string>;
    description: FormControl<string>;
    startDate: FormControl<string>;
    endDate: FormControl<string>;
    progress: FormControl<number | null>;
    statusId: FormControl<string>;
    initiativeId: FormControl<string>;
    assignedToId: FormControl<string>;
    color: FormControl<string>;
    icon: FormControl<string>;
    image: FormControl<File | null>;
};
