import { environment } from '../../../../environments/environments';
import { LookupItem } from '../../../shared/models/lookup.model';
import { CreateTaskRequest, Task } from '../models/task.model';

export type TaskFormValue = Omit<CreateTaskRequest, 'progress'> & {
    progress: number | null;
};

export function createEmptyTaskFormValue(): TaskFormValue {
    return {
        name: '',
        description: '',
        startDate: '',
        endDate: '',
        progress: null,
        statusId: '',
        initiativeId: '',
        assignedToId: '',
        color: '',
        icon: '',
        image: null
    };
}

export function mapTaskToFormValue(task: Task): TaskFormValue {
    return {
        name: task.name ?? '',
        description: task.description ?? '',
        startDate: toDateInputValue(task.startDate ?? ''),
        endDate: toDateInputValue(task.endDate ?? ''),
        progress: task.progress ?? null,
        statusId: task.statusId ?? '',
        initiativeId: task.initiativeId ?? '',
        assignedToId: task.assignedToId ?? '',
        color: task.color ?? '',
        icon: task.icon ?? '',
        image: null
    };
}

export function toIsoDate(value: string, endOfDay: boolean): string {
    const parsedDate = new Date(value);
    if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        parsedDate.setHours(23, 59, 59, 999);
    }

    return Number.isNaN(parsedDate.getTime()) ? value : parsedDate.toISOString();
}

export function toDateInputValue(value: string): string {
    const parsedDate = new Date(value);
    if (Number.isNaN(parsedDate.getTime())) {
        return '';
    }

    return parsedDate.toISOString().slice(0, 10);
}

export function buildTaskFormData(form: TaskFormValue): FormData {
    const formData = new FormData();
    formData.append('Name', form.name.trim());
    formData.append('Description', form.description.trim());
    formData.append('StartDate', toIsoDate(form.startDate, false));
    formData.append('EndDate', toIsoDate(form.endDate, true));
    formData.append('Progress', String(Number(form.progress)));
    formData.append('StatusId', form.statusId);
    formData.append('InitiativeId', form.initiativeId);
    formData.append('AssignedToId', form.assignedToId);
    formData.append('Color', form.color);
    formData.append('Icon', form.icon);

    if (form.image) {
        formData.append('Image', form.image);
    }

    return formData;
}

export function getLookupKey(item: LookupItem): string {
    return item.key ?? item.id ?? item.name;
}

export function getLookupValue(items: LookupItem[], key: string, fallback: string): string {
    return items.find(item => getLookupKey(item) === key)?.value
        ?? items.find(item => getLookupKey(item) === key)?.name
        ?? fallback;
}

export function getTaskImageFileUrl(imageId: string): string {
    return `${environment.apiUrl}/Images/${imageId}/file`;
}
