import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { IconComponent } from '../../../shared/ui/icon/icon.component';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';

interface SidebarNavigationItem {
  label: string;
  icon: string;
  route: string;
  section?: string;
  brandImage?: string;
  featured?: boolean;
  adminOnly?: boolean;
  aiOnly?: boolean;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, IconComponent],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
  @Input()
  state: 'expanded' | 'collapsed' | 'mobile-open' = 'expanded';

  @Output()
  navigationSelected = new EventEmitter<void>();

  @Output()
  closeRequested = new EventEmitter<void>();

  @Output()
  toggleRequested = new EventEmitter<void>();

  private auth = inject(AuthService);
  private router = inject(Router);

  get isCollapsed(): boolean {
    return this.state === 'collapsed';
  }

  get isMobileOpen(): boolean {
    return this.state === 'mobile-open';
  }

  get toggleIcon(): string {
    return this.isCollapsed ? 'layout-sidebar-left-expand' : 'layout-sidebar-left-collapse';
  }

  get toggleLabel(): string {
    return this.isCollapsed ? 'Open sidebar' : 'Close sidebar';
  }

  get userName(): string { return this.auth.displayName; }
  get userRole(): string { return this.auth.displayRole; }
  get userInitials(): string {
    return this.userName.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  }

  private readonly allNavigation: SidebarNavigationItem[] = [

    {
      label: 'Home',
      icon: 'home',
      route: '/home',
      section: 'Overview'
    },

    {
      label: 'Dashboard',
      icon: 'layout-dashboard',
      route: '/dashboard'
    },

    {
      label: 'ORQIST Assistant',
      icon: 'sparkles',
      brandImage: 'images/ORQAI.png',
      route: '/ai',
      section: 'AI Workspace',
      featured: true,
      aiOnly: true
    },

    {
      label: 'Initiatives',
      icon: 'folder',
      route: '/initiatives',
      section: 'Work Management'
    },

    {
      label: 'Tasks',
      icon: 'checklist',
      route: '/tasks'
    },

    {
      label: 'Statuses',
      icon: 'tags',
      route: '/statuses',
      section: 'Administration',
      adminOnly: true
    },

    {
      label: 'Dependency Types',
      icon: 'git-branch',
      route: '/dependency-types',
      adminOnly: true
    },

    {
      label: 'Users',
      icon: 'users',
      route: '/users',
      adminOnly: true
    }

  ];

  get navigation(): SidebarNavigationItem[] {
    return this.allNavigation.filter(item =>
      (!item.adminOnly || this.auth.isAdmin()) && (!item.aiOnly || this.auth.canAccessAi())
    );
  }

  logout(): void {
    this.auth.logout();
    
    this.router.navigate([
      '/auth/login'
    ]);
  }

}
