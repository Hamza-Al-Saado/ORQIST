export interface LookupItem {
    id: string;
    name: string;
    description?: string | null;
    color?: string | null;
    key?: string | null;
    value?: string | null;
}

export interface LookupResponse<T extends LookupItem = LookupItem> {
    data?: T[];
    Data?: T[];
    items?: T[];
    Items?: T[];
    result?: T[];
    Result?: T[];
}

export interface TaskStyleOptions {
    colors?: LookupItem[];
    Colors?: LookupItem[];
    icons?: LookupItem[];
    Icons?: LookupItem[];
}

export type StyleOptions = {
    colors: LookupItem[];
    icons: LookupItem[];
};
