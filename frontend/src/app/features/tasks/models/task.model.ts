export interface Task {
    id: string;
    name: string;
    description: string;
    startDate: string;
    endDate: string;
    progress: number;
    statusId: string;
    initiativeId: string;
    assignedToId: string;
    createdById: string;
    createdAt?: string;
    imageId: string | null;
    imageUrl?: string | null;
    thumbnailUrl?: string | null;
    filePath?: string | null;
    imageFileName?: string | null;
    imageContentType?: string | null;
    imageSizeInBytes?: number | null;
    updatedById: string | null;
    color?: string | null;
    icon?: string | null;
    statusName?: string | null;
    assignedToName?: string | null;
    isAISuggested?: boolean;
    assignee?: string;
    priority?: 'Low' | 'Medium' | 'High';
    initiativeName?: string;
}

export interface KanbanStatus {
    id: string;
    statusId: string | null;
    name: string;
    color: string;
    tasks: Task[];
}

export interface TaskBoardColumn {
    statusId: string | null;
    statusName: string;
    color?: string | null;
    taskCount: number;
    tasks: Task[];
}

export interface CreateTaskRequest {
    name: string;
    description: string;
    startDate: string;
    endDate: string;
    progress: number;
    statusId: string;
    initiativeId: string;
    assignedToId: string;
    color: string;
    icon: string;
    image?: File | null;
}

export type UpdateTaskRequest = CreateTaskRequest;

export interface TaskSaveResponse {
    data?: Task;
    Data?: Task;
}
