import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { ApiService } from '../../../core/services/api.service';
import { AppUser, CreateUserRequest, UpdateUserRequest } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
    private readonly api = inject(ApiService);
    private readonly endpoint = 'Users';

    getUsers(): Observable<AppUser[]> {
        return this.api.get<AppUser[]>(this.endpoint);
    }

    createUser(payload: CreateUserRequest): Observable<AppUser> {
        const formData = new FormData();
        formData.append('name', payload.name);
        formData.append('email', payload.email);
        formData.append('password', payload.password);
        formData.append('confirmPassword', payload.confirmPassword);
        formData.append('phoneNumber', payload.phoneNumber);
        formData.append('roleId', payload.roleId);
        formData.append('canAccessAi', String(payload.canAccessAi));

        if (payload.image) {
            formData.append('image', payload.image, payload.image.name);
        }

        return this.api.post<AppUser>(this.endpoint, formData);
    }

    updateUser(id: string, payload: UpdateUserRequest): Observable<AppUser> {
        const formData = new FormData();
        formData.append('name', payload.name);
        formData.append('canAccessAi', String(payload.canAccessAi));

        if (payload.image) {
            formData.append('image', payload.image, payload.image.name);
        }

        return this.api
            .put<{ data: AppUser }>(`${this.endpoint}/${id}`, formData)
            .pipe(map(response => response.data));
    }

    deleteUser(id: string): Observable<void> {
        return this.api.delete<void>(`${this.endpoint}/${id}`);
    }
}
