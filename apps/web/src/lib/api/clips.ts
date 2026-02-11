import { apiClient } from '@/lib/api-client';
import type { Clip, UpdateClipDto } from '@viralclip/shared';

export const clipApi = {
  getByProjectId: (projectId: string) =>
    apiClient.get<Clip[]>('/clips', { params: { projectId } }),

  getById: (id: string) => apiClient.get<Clip>(`/clips/${id}`),

  update: (id: string, data: UpdateClipDto) => apiClient.patch<Clip>(`/clips/${id}`, data),

  delete: (id: string) => apiClient.delete(`/clips/${id}`),

  download: (id: string) => {
    window.open(`${process.env.NEXT_PUBLIC_API_URL}/clips/${id}/download`, '_blank');
  },
};
