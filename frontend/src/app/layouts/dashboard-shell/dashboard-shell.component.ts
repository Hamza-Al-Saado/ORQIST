import { CommonModule } from '@angular/common';
import { Component, DestroyRef, HostListener, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './sidebar/sidebar.component';
import { TopbarComponent } from './topbar/topbar.component';
import { AuthService } from '../../core/services/auth.service';
import { OrqaiChatComponent } from '../../shared/components/orqai-chat/orqai-chat.component';

@Component({
  selector: 'app-dashboard-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, TopbarComponent, OrqaiChatComponent],
  templateUrl: './dashboard-shell.component.html',
  styleUrl: './dashboard-shell.component.scss'
})
export class DashboardShellComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  isSidebarCollapsed = false;
  isMobileSidebarOpen = false;
  isOrqaiOpen = false;

  ngOnInit(): void {
    this.auth.loadCurrentProfile().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  get sidebarState(): 'expanded' | 'collapsed' | 'mobile-open' {
    if (this.isMobileSidebarOpen) {
      return 'mobile-open';
    }

    return this.isSidebarCollapsed ? 'collapsed' : 'expanded';
  }

  get isMobileViewport(): boolean {
    return window.innerWidth <= 900;
  }

  toggleSidebar(): void {
    if (this.isMobileViewport) {
      this.isMobileSidebarOpen = !this.isMobileSidebarOpen;
      return;
    }

    this.isSidebarCollapsed = !this.isSidebarCollapsed;
  }

  closeMobileSidebar(): void {
    this.isMobileSidebarOpen = false;
  }

  @HostListener('window:resize')
  onResize(): void {
    if (!this.isMobileViewport) {
      this.isMobileSidebarOpen = false;
    }
  }

}
