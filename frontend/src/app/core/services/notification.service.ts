import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { AppNotification, TaskActivity } from '../models/notification.model';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly api = inject(ApiService);
  private readonly endpoint = 'Notifications';

  getNotifications(): Observable<AppNotification[]> { return this.api.get<AppNotification[]>(this.endpoint); }
  getUnreadCount(): Observable<{ count: number }> { return this.api.get<{ count: number }>(`${this.endpoint}/unread-count`); }
  markRead(id: string): Observable<void> { return this.api.patch<void>(`${this.endpoint}/${id}/read`, {}); }
  markAllRead(): Observable<void> { return this.api.patch<void>(`${this.endpoint}/read-all`, {}); }
  getTaskActivity(taskId: string): Observable<TaskActivity[]> {
    return this.api.get<TaskActivity[]>(`${this.endpoint}/activity/task/${taskId}`);
  }
}
