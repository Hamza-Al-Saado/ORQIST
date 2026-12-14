export interface TaskComment {
    id: string;
    content: string;
    createdAt: string | null;
    userId: string | null;
    userName?: string | null;
    taskId: string | null;
}

export interface CreateTaskCommentRequest {
    content: string;
    userId: string;
    taskId: string;
}
