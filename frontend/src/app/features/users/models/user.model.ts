export interface AppUser {
    id: string;
    name: string;
    email: string;
    phoneNumber: string;
    roleId: string;
    roleName: string;
    canAccessAi: boolean;
    imageId?: string | null;
    imageUrl?: string | null;
    clientId?: string;
    clientName?: string;
}

export interface CreateUserRequest {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    phoneNumber: string;
    roleId: string;
    canAccessAi: boolean;
    image?: File;
    imageId?: string | null;
}

export interface UpdateUserRequest {
    name: string;
    canAccessAi: boolean;
    image?: File;
}
