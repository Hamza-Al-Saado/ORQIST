import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import {
    GanttBarClickEvent,
    GanttConfigService,
    GanttI18nLocale,
    GanttItem,
    GanttTableItemClickEvent,
    GanttViewType,
    GANTT_GLOBAL_CONFIG,
    GANTT_I18N_LOCALE_TOKEN,
    NgxGanttComponent,
    NgxGanttTableColumnComponent,
    NgxGanttTableComponent,
    defaultConfig,
    enUsLocale
} from '@worktile/gantt';

import { Task } from '../../models/task.model';

type GanttScale = 'day' | 'week' | 'month';
type TaskGanttItem = GanttItem<Task>;

@Component({
    selector: 'app-task-gantt',
    standalone: true,
    imports: [
        CommonModule,
        NgxGanttComponent,
        NgxGanttTableComponent,
        NgxGanttTableColumnComponent
    ],
    templateUrl: './task-gantt.component.html',
    styleUrl: './task-gantt.component.scss',
    providers: [
        GanttConfigService,
        {
            provide: GANTT_GLOBAL_CONFIG,
            useValue: {
                ...defaultConfig,
                locale: GanttI18nLocale.enUs
            }
        },
        {
            provide: GANTT_I18N_LOCALE_TOKEN,
            useValue: enUsLocale,
            multi: true
        }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TaskGanttComponent {
    private sourceTasks: Task[] = [];

    @Input()
    set tasks(value: Task[]) {
        this.sourceTasks = value ?? [];
        this.items = this.toGanttItems(this.sourceTasks);
        this.updateTimelineRange();
    }

    @Output() editTask = new EventEmitter<Task>();

    items: TaskGanttItem[] = [];
    scale: GanttScale = 'week';
    viewType = GanttViewType.week;
    timelineStart = Date.now();
    timelineEnd = Date.now() + 24 * 60 * 60 * 1000;

    readonly styles = {
        lineHeight: 56,
        barHeight: 28,
        headerHeight: 68
    };

    get scheduledTasksCount(): number {
        return this.items.length;
    }

    get completedTasksCount(): number {
        return this.sourceTasks.filter(task => task.progress >= 100).length;
    }

    get dateRangeLabel(): string {
        if (!this.items.length) {
            return 'No scheduled dates';
        }

        const starts = this.items.map(item => new Date(item.start as Date).getTime());
        const ends = this.items.map(item => new Date(item.end as Date).getTime());
        const start = new Date(Math.min(...starts));
        const end = new Date(Math.max(...ends));
        const formatter = new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            year: start.getFullYear() === end.getFullYear() ? undefined : 'numeric'
        });
        const endFormatter = new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });

        return `${formatter.format(start)} – ${endFormatter.format(end)}`;
    }

    get ganttHeight(): number {
        const calendarHeaderHeight = this.styles.headerHeight;
        const rowsHeight = this.items.length * this.styles.lineHeight;
        const footerAndScrollbarHeight = 48;

        return Math.min(
            640,
            Math.max(220, calendarHeaderHeight + rowsHeight + footerAndScrollbarHeight)
        );
    }

    setScale(scale: GanttScale): void {
        this.scale = scale;
        this.viewType = GanttViewType[scale];
        this.updateTimelineRange();
    }

    onBarClick(event: GanttBarClickEvent<unknown>): void {
        this.emitTask(event.item as GanttItem<Task>);
    }

    onTableItemClick(event: GanttTableItemClickEvent<unknown>): void {
        if (event.current) {
            this.emitTask(event.current as GanttItem<Task>);
        }
    }

    getStatus(task: Task): string {
        return task.statusName || 'No status';
    }

    getAssignee(task: Task): string {
        return task.assignedToName || task.assignee || 'Unassigned';
    }

    private emitTask(item: GanttItem<Task>): void {
        if (item.origin) {
            this.editTask.emit(item.origin);
        }
    }

    private toGanttItems(tasks: Task[]): TaskGanttItem[] {
        return tasks
            .reduce<TaskGanttItem[]>((items, task) => {
                const start = this.parseDate(task.startDate);
                const end = this.parseDate(task.endDate, true);

                if (!start || !end) {
                    return items;
                }

                items.push({
                    id: task.id,
                    title: task.name,
                    start,
                    end: end < start ? start : end,
                    progress: Math.min(1, Math.max(0, (task.progress ?? 0) / 100)),
                    color: task.color || '#7c5cff',
                    draggable: false,
                    itemDraggable: false,
                    linkable: false,
                    origin: task
                });

                return items;
            }, [])
            .sort((left, right) =>
                new Date(left.start as Date).getTime() - new Date(right.start as Date).getTime()
            );
    }

    private updateTimelineRange(): void {
        if (!this.items.length) {
            this.timelineStart = Date.now();
            this.timelineEnd = this.timelineStart + 24 * 60 * 60 * 1000;
            return;
        }

        const firstTaskStart = Math.min(...this.items.map(item => new Date(item.start as Date).getTime()));
        const lastTaskEnd = Math.max(...this.items.map(item => new Date(item.end as Date).getTime()));
        const day = 24 * 60 * 60 * 1000;
        // A small visual margin keeps the first/last bars readable without adding empty weeks or months.
        const padding = this.scale === 'day' ? day : this.scale === 'week' ? 2 * day : 3 * day;

        this.timelineStart = firstTaskStart - padding;
        this.timelineEnd = Math.max(lastTaskEnd + padding, firstTaskStart + day);
    }

    private parseDate(value: string, endOfDay = false): Date | null {
        if (!value) {
            return null;
        }

        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return null;
        }

        if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
            date.setHours(23, 59, 59, 999);
        }

        return date;
    }
}
