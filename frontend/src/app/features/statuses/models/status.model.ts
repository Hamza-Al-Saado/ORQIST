export interface TaskStatus {
    id: string;
    name: string;
    description: string;
    color: string;
}

export interface CreateStatusRequest {
    name: string;
    description: string;
    color: string;
}

export type UpdateStatusRequest = CreateStatusRequest;
