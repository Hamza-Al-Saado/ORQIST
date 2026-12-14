import {
  Component,
  ElementRef,
  HostListener,
  Input,
  OnDestroy,
  ViewChild,
  ViewEncapsulation,
  signal
} from '@angular/core';

@Component({
  selector: 'app-dropdown',
  standalone: true,
  imports: [],
  templateUrl: './dropdown.component.html',
  styleUrl: './dropdown.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class DropdownComponent implements OnDestroy {

  isOpen = signal(false);
  menuPosition = signal({ top: 0, left: 0, width: 220, maxHeight: 320, ready: false, opensUp: false });
  @Input() position: 'left' | 'right' = 'right';
  @Input() closeOnMenuClick = false;
  @Input() menuWidth?: number;
  @Input() menuMaxHeight = 320;
  @ViewChild('triggerElement') private triggerElement?: ElementRef<HTMLElement>;
  @ViewChild('menuElement') private menuElement?: ElementRef<HTMLElement>;

  private readonly viewportGap = 8;
  private scrollFrame = 0;
  private readonly scrollHandler = (event: Event) => {
    const menu = this.menuElement?.nativeElement;
    if (!this.isOpen() || (menu && menu.contains(event.target as Node | null))) return;
    cancelAnimationFrame(this.scrollFrame);
    this.scrollFrame = requestAnimationFrame(() => this.placeMenu());
  };

  constructor(private elementRef: ElementRef<HTMLElement>) {
    document.addEventListener('scroll', this.scrollHandler, true);
  }

  ngOnDestroy(): void {
    document.removeEventListener('scroll', this.scrollHandler, true);
    cancelAnimationFrame(this.scrollFrame);
  }

  toggle(): void {
    if (this.isOpen()) {
      this.close();
      return;
    }

    this.menuPosition.update(value => ({ ...value, ready: false }));
    this.isOpen.set(true);
    requestAnimationFrame(() => {
      const menu = this.menuElement?.nativeElement as (HTMLElement & { showPopover?: () => void }) | undefined;
      try { menu?.showPopover?.(); } catch { /* The menu may already be in the top layer. */ }
      this.placeMenu();
    });
  }

  close(): void {
    const menu = this.menuElement?.nativeElement as (HTMLElement & { hidePopover?: () => void }) | undefined;
    try { menu?.hidePopover?.(); } catch { /* It is safe to close an already hidden menu. */ }
    this.isOpen.set(false);
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    if (this.isOpen()) {
      this.placeMenu();
    }
  }

  onMenuClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (this.closeOnMenuClick && target?.closest('button, [role="option"], [data-dropdown-close]')) {
      this.close();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {

    const clickedInside =
      this.elementRef.nativeElement.contains(
        event.target as Node | null
      );

    if (!clickedInside) {
      this.close();
    }

  }

  private placeMenu(): void {
    const trigger = this.triggerElement?.nativeElement;
    const menu = this.menuElement?.nativeElement;
    if (!trigger || !menu || !this.isOpen()) return;

    const triggerRect = trigger.getBoundingClientRect();
    const host = this.elementRef.nativeElement;
    const compact = host.classList.contains('compact-actions-menu');
    const actions = host.classList.contains('actions-dropdown');
    const width = Math.min(
      window.innerWidth - this.viewportGap * 2,
      this.menuWidth ?? (compact ? 132 : actions ? 270 : Math.max(220, Math.round(triggerRect.width)))
    );

    // Apply the final width before measuring the menu's natural height.
    menu.style.width = `${width}px`;
    menu.style.maxHeight = `${this.menuMaxHeight}px`;
    const naturalHeight = Math.min(menu.scrollHeight, this.menuMaxHeight);
    const spaceBelow = window.innerHeight - triggerRect.bottom - this.viewportGap * 2;
    const spaceAbove = triggerRect.top - this.viewportGap * 2;
    const opensUp = spaceBelow < naturalHeight && spaceAbove > spaceBelow;
    const availableHeight = Math.max(96, opensUp ? spaceAbove : spaceBelow);
    const maxHeight = Math.min(this.menuMaxHeight, availableHeight);
    const renderedHeight = Math.min(naturalHeight, maxHeight);

    let left = this.position === 'left' ? triggerRect.left : triggerRect.right - width;
    left = Math.max(this.viewportGap, Math.min(left, window.innerWidth - width - this.viewportGap));
    const top = opensUp
      ? Math.max(this.viewportGap, triggerRect.top - renderedHeight - this.viewportGap)
      : Math.min(window.innerHeight - renderedHeight - this.viewportGap, triggerRect.bottom + this.viewportGap);

    this.menuPosition.set({ top, left, width, maxHeight, ready: true, opensUp });
  }

}
