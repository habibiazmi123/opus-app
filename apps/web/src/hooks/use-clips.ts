import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { clipApi } from '@/lib/api/clips';
import { projectKeys } from './use-projects';
import type { UpdateClipDto, Clip } from '@viralclip/shared';

// Query keys
export const clipKeys = {
  all: ['clips'] as const,
  byProject: (projectId: string) => [...clipKeys.all, 'project', projectId] as const,
  details: () => [...clipKeys.all, 'detail'] as const,
  detail: (id: string) => [...clipKeys.details(), id] as const,
};

/**
 * Hook to fetch all clips for a specific project.
 */
export function useClipsByProject(projectId: string) {
  return useQuery({
    queryKey: clipKeys.byProject(projectId),
    queryFn: () => clipApi.getByProjectId(projectId),
    enabled: !!projectId,
  });
}

/**
 * Hook to fetch a single clip by ID.
 */
export function useClip(id: string) {
  return useQuery({
    queryKey: clipKeys.detail(id),
    queryFn: () => clipApi.getById(id),
    enabled: !!id,
  });
}

/**
 * Update clip mutation.
 * Optimistically updates cache and invalidates related queries.
 */
export function useUpdateClipMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateClipDto }) =>
      clipApi.update(id, data),
    onSuccess: (updatedClip: Clip) => {
      // Update the individual clip in cache
      queryClient.setQueryData(clipKeys.detail(updatedClip.id), updatedClip);
      // Invalidate the project's clip list
      queryClient.invalidateQueries({
        queryKey: clipKeys.byProject(updatedClip.projectId),
      });
    },
  });
}

/**
 * Delete clip mutation.
 * Removes the clip from cache and invalidates project clips.
 */
export function useDeleteClipMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => clipApi.delete(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: clipKeys.detail(id) });
      // Invalidate all clip lists since we don't know the projectId
      queryClient.invalidateQueries({ queryKey: clipKeys.all });
      // Also invalidate project details since clip count may change
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

/**
 * Triggers clip download in a new tab.
 * Not a mutation since it's a side-effect-only action.
 */
export function downloadClip(id: string) {
  clipApi.download(id);
}
