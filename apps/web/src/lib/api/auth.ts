import { apiClient } from '@/lib/api-client';
import type {
  User,
  LoginDto,
  CreateUserDto,
  AuthResponse,
} from '@viralclip/shared';

// Mock data for development when backend is not ready
const MOCK_USER: User = {
  id: 'u1',
  email: 'test@example.com',
  name: 'Test User',
  createdAt: new Date(),
  updatedAt: new Date(),
};

const MOCK_AUTH_RESPONSE: AuthResponse = {
  accessToken: 'mock-jwt-token',
  user: MOCK_USER,
};

// Helper to simulate API delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const authApi = {
  login: async (_data: LoginDto) => {
    // Return mock data for now
    await delay(1000);
    return MOCK_AUTH_RESPONSE;
    // Original: return apiClient.post<AuthResponse>('/auth/login', data)
  },

  register: async (_data: CreateUserDto) => {
    // Return mock data for now
    await delay(1000);
    return MOCK_AUTH_RESPONSE;
    // Original: return apiClient.post<AuthResponse>('/auth/register', data)
  },

  logout: () => {
    apiClient.clearToken();
  },

  getCurrentUser: async () => {
    await delay(500);
    return MOCK_USER;
    // Original: return apiClient.get<User>('/auth/me')
  },
};
