export interface Initiative {
    id: string;
    name: string;
    description: string;
    startDate: string;
    endDate: string;
    progress: number;
    isAISuggested: boolean;
    imageId: string | null;
    imageUrl?: string | null;
    thumbnailUrl?: string | null;
    filePath?: string | null;
    statusId?: string | null;
    statusName?: string | null;
    assignedToId?: string | null;
    assignedTo?: string | null;
    assignedToName?: string | null;
    color?: string | null;
    icon?: string | null;
    taskCount?: number | null;
    tasksCount?: number | null;
    createdBy: string;
    createdAt?: string;
    imageFileName?: string | null;
    imageSizeInBytes?: number | null;
    updatedAt: string | null;
    updatedBy: string | null;
}

export interface CreateInitiativeRequest {
    name: string;
    description: string;
    startDate: string;
    endDate: string;
    progress: number;
    isAISuggested: boolean;
    statusId: string;
    assignedToId: string;
    color: string;
    icon: string;
    image?: File | null;
}

export type UpdateInitiativeRequest = CreateInitiativeRequest;

export interface InitiativeSaveResponse {
    data?: Initiative;
    Data?: Initiative;
}
