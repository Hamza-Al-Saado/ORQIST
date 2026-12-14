import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconComponent } from "../../ui/icon/icon.component";

export type ItemsViewMode = 'grid' | 'list' | 'board' | 'gantt';

@Component({
    selector: 'app-items-toolbar',
    standalone: true,
    imports: [
    CommonModule, FormsModule,
    IconComponent
],
    templateUrl: './items-toolbar.component.html',
    styleUrls: ['./items-toolbar.component.scss']
})
export class ItemsToolbarComponent implements OnDestroy {
    private searchTimer: ReturnType<typeof setTimeout> | undefined;

    @Input() createButtonLabel = 'Create';
    @Input() aiActionLabel = '';
    @Input() aiActionIcon = 'sparkles';
    @Input() filterLabel = 'Filter';
    @Input() filterActive = false;
    @Input() filterExpanded = false;

    @Input() searchPlaceholder =
        'Search by title, team, or status...';

    @Input() viewMode: ItemsViewMode = 'grid';

    @Input() showBoardView = false;

    @Input() showGanttView = false;

    @Output() viewModeChange =
        new EventEmitter<any>();

    @Output() search =
        new EventEmitter<string>();

    @Output() filter =
        new EventEmitter<void>();

    @Output() sort =
        new EventEmitter<void>();

    @Output() create =
        new EventEmitter<void>();

    @Output() aiAction = new EventEmitter<void>();

    @Input() searchValue = '';

    changeView(mode: ItemsViewMode): void {
        this.viewMode = mode;
        this.viewModeChange.emit(mode);
    }

    onSearch(): void {
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.search.emit(this.searchValue), 300);
    }

    ngOnDestroy(): void {
        clearTimeout(this.searchTimer);
    }

    onFilter(): void {
        this.filter.emit();
    }

    onSort(): void {
        this.sort.emit();
    }

    onCreate(): void {
        this.create.emit();
    }
}
