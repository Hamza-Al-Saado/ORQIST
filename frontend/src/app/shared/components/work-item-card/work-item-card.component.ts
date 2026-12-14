import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IconComponent } from "../../ui/icon/icon.component";
import { DropdownComponent } from '../../ui/dropdown/dropdown.component';
import { DataTableAction } from '../../ui/data-table/data-table.types';
import { ApiImageUrlPipe } from '../../pipes/api-image-url.pipe';

@Component({
    selector: 'app-work-item-card',
    standalone: true,
    imports: [
    CommonModule,
    IconComponent,
    DropdownComponent,
    ApiImageUrlPipe
],
    templateUrl: './work-item-card.component.html',
    styleUrls: ['./work-item-card.component.scss']
})
export class WorkItemCardComponent {
    @Input({ required: true }) workItem!: any;
    @Input() actions: DataTableAction<any>[] = [];
    @Input() itemType: 'task' | 'initiative' = 'task';
    @Input() statusLabel = '';
    @Input() assignedToLabel = '';
    @Input() selected = false;
    @Output() selectedChange = new EventEmitter<any>();

    selectCard(): void {
        this.selectedChange.emit(this.workItem);
    }

    onCardKeydown(event: KeyboardEvent): void {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            this.selectCard();
        }
    }

    get hasActions(): boolean {
        return this.actions.length > 0;
    }

    isActionDisabled(action: DataTableAction<any>): boolean {
        return action.disabled?.(this.workItem) ?? false;
    }

    runAction(action: DataTableAction<any>): void {
        if (this.isActionDisabled(action)) {
            return;
        }

        action.onClick(this.workItem);
    }

    get status(): string {
        if (this.statusLabel) {
            return this.statusLabel;
        }

        const progress = this.progress;

        if (progress === 100) return 'Completed';
        if (progress >= 51) return 'Near Completion';
        if (progress >= 26) return 'In Progress';

        return 'Not Started';
    }

    get statusClass(): string {
        const progress = this.progress;

        if (progress === 100) return 'completed';
        if (progress >= 51) return 'near-completion';
        if (progress >= 26) return 'in-progress';

        return 'not-started';
    }

    get durationLabel(): string {
        const start = new Date(this.workItem.startDate);
        const end = new Date(this.workItem.endDate);
        const days = Math.max(
            1,
            Math.ceil((end.getTime() - start.getTime()) / 86400000)
        );

        const months = (
            (end.getFullYear() - start.getFullYear()) * 12 +
            (end.getMonth() - start.getMonth())
        );

        if (months < 1) {
            return `${days} days`;
        }

        return `${months} mo`;
    }

    get title(): string {
        return this.workItem.name || this.workItem.title || 'Untitled';
    }

    get description(): string {
        return this.workItem.description?.trim() || 'No description';
    }

    get progress(): number {
        const value = Number(this.workItem.progress ?? 0);
        return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
    }

    get accentColor(): string {
        return this.workItem.color || '#2563EB';
    }

    get iconClass(): string {
        const icon = this.workItem.icon || (this.itemType === 'initiative' ? 'ti ti-rocket' : 'ti ti-checklist');
        return icon.includes('ti ') ? icon : `ti ti-${icon}`;
    }

    get assignee(): string {
        // Never expose an internal user ID as a presentation fallback.
        return this.assignedToLabel || this.workItem.assignedToName || this.workItem.assignee || 'Unassigned';
    }

    get taskCountLabel(): string {
        const count = this.workItem.taskCount ?? this.workItem.tasksCount;
        return Number.isFinite(Number(count)) ? `${count} tasks` : '';
    }

    get imageUrl(): string {
        return this.workItem.thumbnailUrl || this.workItem.imageUrl || this.workItem.filePath || '';
    }

    get hasImage(): boolean {
        return Boolean(this.imageUrl);
    }

    get dateRangeLabel(): string {
        return `${this.formatDate(this.workItem.startDate)} - ${this.formatDate(this.workItem.endDate || this.workItem.dueDate)}`;
    }

    private formatDate(value: string | null | undefined): string {
        const date = new Date(value ?? '');
        if (Number.isNaN(date.getTime())) {
            return 'No date';
        }

        return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    }
}
