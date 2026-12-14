export interface DataTableColumn {
    key: string;
    label: string;
    cellClass?: string;
}

export interface DataTableAction<T = any> {
    label: string;
    icon?: string;
    variant?: 'default' | 'danger';
    disabled?: (row: T) => boolean;
    onClick: (row: T) => void;
}
