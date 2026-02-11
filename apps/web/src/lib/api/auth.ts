import { apiClient } from '@/lib/api-client';
import type {
  User,
  LoginDto,
  CreateUserDto,
  AuthResponse,
} from '@viralclip/shared';

export const authApi = {
  login: async (data: LoginDto) => {
    return apiClient.post<AuthResponse>('/auth/login', data)
  },

  register: async (data: CreateUserDto) => {
    return apiClient.post<AuthResponse>('/auth/register', data)
  },

  logout: () => {
    apiClient.clearToken();
  },

  getCurrentUser: async () => {
    return apiClient.get<User>('/auth/me')
  },
};
