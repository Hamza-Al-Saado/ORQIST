export interface TaskDependency {
  id: string;
  dependencyTypeId: string;
  predecessorId: string;
  successorId: string;
  dependencyTypeName?: string;
  predecessorName?: string;
  successorName?: string;
}

export interface CreateTaskDependencyRequest {
  dependencyTypeId: string;
  predecessorId: string;
  successorId: string;
}
