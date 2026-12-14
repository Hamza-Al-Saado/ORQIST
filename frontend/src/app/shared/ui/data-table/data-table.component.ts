import { CommonModule } from '@angular/common';
import { AfterContentInit, Component, ContentChildren, EventEmitter, Input, Output, QueryList } from '@angular/core';

import { DropdownComponent } from '../dropdown/dropdown.component';
import { IconComponent } from '../icon/icon.component';
import { DataTableCellDirective } from './data-table-cell.directive';
import { DataTableAction, DataTableColumn } from './data-table.types';

@Component({
    selector: 'app-data-table',
    standalone: true,
    imports: [
        CommonModule,
        DropdownComponent,
        IconComponent
    ],
    templateUrl: './data-table.component.html',
    styleUrl: './data-table.component.scss'
})
export class DataTableComponent implements AfterContentInit {
    @Input()
    title = '';

    @Input()
    rows: any[] = [];

    @Input()
    columns: DataTableColumn[] = [];

    @Input()
    actions: DataTableAction[] = [];

    @Input() selectedRowId: string | null = null;
    @Output() rowSelected = new EventEmitter<any>();

    selectRow(row: any): void { this.rowSelected.emit(row); }

    onRowKeydown(event: KeyboardEvent, row: any): void {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            this.selectRow(row);
        }
    }

    @ContentChildren(DataTableCellDirective)
    private cellTemplates!: QueryList<DataTableCellDirective>;

    private readonly templateMap = new Map<string, DataTableCellDirective>();

    ngAfterContentInit(): void {
        this.syncTemplateMap();
        this.cellTemplates.changes.subscribe(() => this.syncTemplateMap());
    }

    get hasActions(): boolean {
        return this.actions.length > 0;
    }

    getValue(row: any, key: string): unknown {
        return row[key];
    }

    getCellTemplate(key: string): DataTableCellDirective | undefined {
        return this.templateMap.get(key);
    }

    isActionDisabled(action: DataTableAction, row: any): boolean {
        return action.disabled?.(row) ?? false;
    }

    runAction(action: DataTableAction, row: any): void {
        if (this.isActionDisabled(action, row)) {
            return;
        }

        action.onClick(row);
    }

    private syncTemplateMap(): void {
        this.templateMap.clear();
        this.cellTemplates.forEach(template => this.templateMap.set(template.key, template));
    }
}
