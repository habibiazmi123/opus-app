import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api/auth';
import { useAuthStore } from './use-auth-store';
import type { LoginDto, CreateUserDto } from '@viralclip/shared';

// Query keys
export const authKeys = {
  all: ['auth'] as const,
  currentUser: () => [...authKeys.all, 'currentUser'] as const,
};

/**
 * Hook to fetch the current authenticated user.
 * Runs on mount if a token exists.
 */
export function useCurrentUser() {
  const { token, setUser, clearAuth } = useAuthStore();

  return useQuery({
    queryKey: authKeys.currentUser(),
    queryFn: async () => {
      const user = await authApi.getCurrentUser();
      setUser(user);
      return user;
    },
    enabled: !!token,
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
    meta: {
      onError: () => {
        clearAuth();
      },
    },
  });
}

/**
 * Login mutation hook.
 * On success: stores token/user in Zustand and redirects to dashboard.
 */
export function useLoginMutation() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: LoginDto) => authApi.login(data),
    onSuccess: (response) => {
      setAuth(response.user, response.accessToken);
      queryClient.setQueryData(authKeys.currentUser(), response.user);
      router.push('/dashboard');
    },
  });
}

/**
 * Register mutation hook.
 * On success: auto-logs in the user and redirects to dashboard.
 */
export function useRegisterMutation() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateUserDto) => {
      // Register then auto-login
      await authApi.register(data);
      const loginResponse = await authApi.login({
        email: data.email,
        password: data.password,
      });
      return loginResponse;
    },
    onSuccess: (response) => {
      setAuth(response.user, response.accessToken);
      queryClient.setQueryData(authKeys.currentUser(), response.user);
      router.push('/dashboard');
    },
  });
}

/**
 * Logout mutation hook.
 * Clears auth state and redirects to login.
 */
export function useLogoutMutation() {
  const router = useRouter();
  const { clearAuth } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      authApi.logout();
    },
    onSuccess: () => {
      clearAuth();
      queryClient.clear();
      router.push('/login');
    },
  });
}
