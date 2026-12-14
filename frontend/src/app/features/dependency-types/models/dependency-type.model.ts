export interface DependencyType {
    id: string;
    name: string;
    description: string;
}

export interface CreateDependencyTypeRequest {
    name: string;
    description: string;
}

export type UpdateDependencyTypeRequest = CreateDependencyTypeRequest;
