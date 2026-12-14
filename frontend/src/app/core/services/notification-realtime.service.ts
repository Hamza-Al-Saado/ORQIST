import { Injectable, signal } from '@angular/core';
import type { HubConnection } from '@microsoft/signalr';
import { Subject } from 'rxjs';
import { environment } from '../../../environments/environments';
import { AppNotification } from '../models/notification.model';

@Injectable({ providedIn: 'root' })
export class NotificationRealtimeService {
  private connection?: HubConnection;
  private readonly receivedSubject = new Subject<AppNotification>();
  readonly notificationReceived$ = this.receivedSubject.asObservable();
  readonly connected = signal(false);

  async start(accessToken: string | null): Promise<void> {
    if (!accessToken || this.connection?.state === 'Connected' || this.connection?.state === 'Connecting') return;

    const hubUrl = `${environment.apiUrl.replace(/\/api\/?$/, '')}/hubs/notifications`;
    const signalR = await import('@microsoft/signalr');
    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, { accessTokenFactory: () => accessToken })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    this.connection.on('notificationReceived', (notification: AppNotification) =>
      this.receivedSubject.next(notification));
    this.connection.onreconnecting(() => this.connected.set(false));
    this.connection.onreconnected(() => this.connected.set(true));
    this.connection.onclose(() => this.connected.set(false));

    try { await this.connection.start(); this.connected.set(true); }
    catch { this.connected.set(false); }
  }

  async stop(): Promise<void> {
    const connection = this.connection;
    this.connection = undefined;
    this.connected.set(false);
    if (connection) await connection.stop();
  }
}
