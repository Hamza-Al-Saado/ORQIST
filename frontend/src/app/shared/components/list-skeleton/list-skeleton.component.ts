import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-list-skeleton',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './list-skeleton.component.html',
  styleUrl: './list-skeleton.component.scss'
})
export class ListSkeletonComponent {
  @Input() mode: 'grid' | 'list' | 'board' | 'gantt' = 'grid';
  @Input() count = 8;

  get placeholders(): number[] {
    return Array.from({ length: this.mode === 'grid' ? this.count : Math.min(this.count, 6) }, (_, index) => index);
  }
}
