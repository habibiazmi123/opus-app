import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { projectApi } from '@/lib/api/projects';
import type { CreateProjectDto } from '@viralclip/shared';

// Query keys
export const projectKeys = {
  all: ['projects'] as const,
  lists: () => [...projectKeys.all, 'list'] as const,
  list: (page: number, pageSize: number) => [...projectKeys.lists(), { page, pageSize }] as const,
  details: () => [...projectKeys.all, 'detail'] as const,
  detail: (id: string) => [...projectKeys.details(), id] as const,
};

/**
 * Hook to fetch paginated list of projects.
 */
export function useProjects(page = 1, pageSize = 10) {
  return useQuery({
    queryKey: projectKeys.list(page, pageSize),
    queryFn: () => projectApi.getAll(page, pageSize),
  });
}

/**
 * Hook to fetch a single project by ID.
 */
export function useProject(id: string) {
  return useQuery({
    queryKey: projectKeys.detail(id),
    queryFn: () => projectApi.getById(id),
    enabled: !!id,
  });
}

/**
 * Create project mutation.
 * Invalidates the projects list on success and optionally navigates to the new project.
 */
export function useCreateProjectMutation(options?: { navigateOnSuccess?: boolean }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateProjectDto) => projectApi.create(data),
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
      if (options?.navigateOnSuccess !== false) {
        router.push(`/dashboard/project/${project.id}`);
      }
    },
  });
}

/**
 * Upload video mutation.
 * This is kept separate from create because it needs progress tracking.
 */
export function useUploadVideoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      projectId,
      file,
      onProgress,
    }: {
      projectId: string;
      file: File;
      onProgress?: (progress: number) => void;
    }) => {
      return projectApi.uploadVideo(projectId, file, onProgress);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

/**
 * Delete project mutation.
 * Removes the project from cache and invalidates lists.
 */
export function useDeleteProjectMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => projectApi.delete(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: projectKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
    },
  });
}
