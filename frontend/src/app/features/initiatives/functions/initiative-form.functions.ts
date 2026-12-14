import { environment } from '../../../../environments/environments';
import { LookupItem } from '../../../shared/models/lookup.model';
import { CreateInitiativeRequest, Initiative } from '../models/initiatives.model';

export type InitiativeFormValue = Omit<CreateInitiativeRequest, 'progress'> & {
    progress: number | null;
};

export function createEmptyInitiativeFormValue(): InitiativeFormValue {
    return {
        name: '',
        description: '',
        startDate: '',
        endDate: '',
        progress: 0,
        isAISuggested: false,
        statusId: '',
        assignedToId: '',
        color: '',
        icon: '',
        image: null
    };
}

export function mapInitiativeToFormValue(initiative: Initiative): InitiativeFormValue {
    return {
        name: initiative.name ?? '',
        description: initiative.description ?? '',
        startDate: toDateTimeLocalValue(initiative.startDate ?? ''),
        endDate: toDateTimeLocalValue(initiative.endDate ?? ''),
        progress: initiative.progress ?? null,
        isAISuggested: false,
        statusId: initiative.statusId ?? '',
        assignedToId: initiative.assignedToId ?? '',
        color: initiative.color ?? '',
        icon: initiative.icon ?? '',
        image: null
    };
}

export function toDateTimeLocalValue(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    return date.toISOString().slice(0, 16);
}

export function buildInitiativeFormData(form: InitiativeFormValue): FormData {
    const formData = new FormData();
    formData.append('Name', form.name.trim());
    formData.append('Description', form.description.trim());
    formData.append('StartDate', new Date(form.startDate).toISOString());
    formData.append('EndDate', new Date(form.endDate).toISOString());
    formData.append('Progress', String(Number(form.progress)));
    formData.append('IsAISuggested', String(form.isAISuggested));
    formData.append('StatusId', form.statusId);
    // The API DTO exposes this field as `AssignedTo`. Sending `AssignedToId`
    // leaves the value as Guid.Empty and causes the initiative insert to fail
    // on the AssignedTo foreign-key constraint.
    formData.append('AssignedTo', form.assignedToId);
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

export function getInitiativeImageFileUrl(imageId: string): string {
    return `${environment.apiUrl}/Images/${imageId}/file`;
}
