import { DOCUMENT } from '@angular/common';
import { AfterViewInit, Directive, ElementRef, EventEmitter, inject, OnDestroy, Output } from '@angular/core';

@Directive({
  selector: '[appClickOutside]',
  standalone: true
})
export class ClickOutsideDirective implements AfterViewInit, OnDestroy {
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private removeListener?: () => void;

  @Output() appClickOutside = new EventEmitter<void>();

  ngAfterViewInit(): void {
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target;
      if (target instanceof Node && !this.elementRef.nativeElement.contains(target)) {
        this.appClickOutside.emit();
      }
    };

    this.document.addEventListener('pointerdown', onPointerDown, true);
    this.removeListener = () => this.document.removeEventListener('pointerdown', onPointerDown, true);
  }

  ngOnDestroy(): void {
    this.removeListener?.();
  }
}
