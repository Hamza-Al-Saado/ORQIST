export interface AppNotification {
  id: string;
  taskId?: string | null;
  initiativeId?: string | null;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface TaskActivity {
  id: string;
  type: string;
  description: string;
  oldValue?: string | null;
  newValue?: string | null;
  createdAt: string;
  actorName: string;
}
