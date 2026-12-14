import { CommonModule, Location } from '@angular/common';
import { Component, DestroyRef, EventEmitter, Input, Output, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, forkJoin, startWith, timer, switchMap } from 'rxjs';

import { IconComponent } from '../../../shared/ui/icon/icon.component';
import { InputComponent } from '../../../shared/ui/input/input.component';
import { DropdownComponent } from '../../../shared/ui/dropdown/dropdown.component';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { AppNotification } from '../../../core/models/notification.model';
import { NotificationRealtimeService } from '../../../core/services/notification-realtime.service';
import { SnackbarService } from '../../../core/services/snackbar.service';

interface PageMeta { label: string; icon: string; parent?: string; }
type NotificationFilter = 'all' | 'unread';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, RouterLink, IconComponent, DropdownComponent],
  templateUrl: './topbar.component.html',
  styleUrls: ['./topbar.component.scss', '../../../shared/ui/dropdown/dropdown.component.scss']
})
export class TopbarComponent {
  @Input() isSidebarCollapsed = false;
  @Input() isMobileSidebarOpen = false;
  @Output() sidebarToggle = new EventEmitter<void>();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly notificationsService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly realtime = inject(NotificationRealtimeService);
  private readonly snackbar = inject(SnackbarService);
  notifications: AppNotification[] = [];
  unreadCount = 0;
  notificationsLoading = false;
  notificationFilter: NotificationFilter = 'all';

  private readonly pages: Record<string, PageMeta> = {
    home: { label: 'Home', icon: 'home' },
    dashboard: { label: 'Dashboard', icon: 'layout-dashboard' },
    initiatives: { label: 'Initiatives', icon: 'folder' },
    tasks: { label: 'Tasks', icon: 'checklist' },
    statuses: { label: 'Statuses', icon: 'tags' },
    'dependency-types': { label: 'Dependency Types', icon: 'git-branch' },
    users: { label: 'Users', icon: 'users' },
    ai: { label: 'ORQIST Assistant', icon: 'sparkles' },
    profile: { label: 'My Profile', icon: 'user-circle' }
  };

  page: PageMeta = this.resolvePage(this.router.url);

  constructor() {
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null)
    ).subscribe(() => this.page = this.resolvePage(this.router.url));
    this.notificationsService.getUnreadCount().pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: result => this.unreadCount = result.count });
    void this.realtime.start(this.auth.getToken());
    this.realtime.notificationReceived$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(notification => {
      const isNew = !this.notifications.some(item => item.id === notification.id);
      if (isNew) this.notifications = [notification, ...this.notifications];
      if (isNew && !notification.isRead) this.unreadCount++;
      this.snackbar.info(notification.message, notification.title, 6000);
    });
    timer(30000, 30000).pipe(
      switchMap(() => this.notificationsService.getUnreadCount()),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({ next: result => this.unreadCount = result.count });
  }

  loadNotifications(): void {
    this.notificationsLoading = true;
    forkJoin({ items: this.notificationsService.getNotifications(), unread: this.notificationsService.getUnreadCount() })
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: result => {
        this.notifications = result.items;
        this.unreadCount = result.unread.count;
        this.notificationsLoading = false;
      },
      error: () => this.notificationsLoading = false
    });
  }

  get visibleNotifications(): AppNotification[] {
    return this.notificationFilter === 'unread' ? this.notifications.filter(item => !item.isRead) : this.notifications;
  }

  setNotificationFilter(filterValue: NotificationFilter): void { this.notificationFilter = filterValue; }

  openNotification(item: AppNotification): void {
    if (!item.isRead) this.notificationsService.markRead(item.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { item.isRead = true; this.unreadCount = Math.max(0, this.unreadCount - 1); }
    });
    if (item.taskId) this.router.navigate(['/tasks', item.taskId]);
    else if (item.initiativeId) this.router.navigate(['/initiatives', item.initiativeId]);
  }

  markAllNotificationsRead(): void {
    this.notificationsService.markAllRead().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.unreadCount = 0; this.notifications = this.notifications.map(item => ({ ...item, isRead: true })); }
    });
  }

  notificationIcon(type: string): string {
    return type === 'comment_added' ? 'message-circle' : type.includes('status_changed') ? 'arrows-exchange' :
      type === 'due_date_changed' ? 'calendar-event' : type === 'initiative_assigned' ? 'target-arrow' : 'user-check';
  }

  get userName(): string { return this.auth.displayName; }
  get userRole(): string { return this.auth.displayRole; }
  get userInitials(): string { return this.userName.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase(); }
  get canGoBack(): boolean { return this.router.url !== '/home'; }

  goBack(): void { this.location.back(); }
  goToProfile(): void { this.router.navigate(['/profile']); }
  logout(): void { void this.realtime.stop(); this.auth.logout(); this.router.navigate(['/auth/login']); }

  private resolvePage(url: string): PageMeta {
    const segment = url.split('?')[0].split('/').filter(Boolean)[0] || 'home';
    return this.pages[segment] || { label: this.toTitle(segment), icon: 'file' };
  }
  private toTitle(value: string): string { return value.replace(/-/g, ' ').replace(/\b\w/g, char => char.toUpperCase()); }
}
