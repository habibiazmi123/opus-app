import { apiClient } from '@/lib/api-client';
import type { AxiosProgressEvent } from 'axios';
import {
  type Project,
  type CreateProjectDto,
  type PaginatedResponse,
} from '@viralclip/shared';

export const projectApi = {
  getAll: async (page = 1, pageSize = 10) => {
    return apiClient.get<PaginatedResponse<Project>>('/projects', {
      params: { page, limit: pageSize },
    });
  },

  getById: async (id: string) => {
    return apiClient.get<Project>(`/projects/${id}`);
  },

  create: async (data: CreateProjectDto) => {
    return apiClient.post<Project>('/projects', data);
  },

  uploadVideo: async (projectId: string, file: File, onProgress?: (progress: number) => void) => {
    const formData = new FormData();
    formData.append('file', file);

    return apiClient.post<{ videoUrl: string }>(`/projects/${projectId}/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent: AxiosProgressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(progress);
        }
      },
    });
  },

  delete: async (id: string) => {
    return apiClient.delete<{ success: true }>(`/projects/${id}`);
  },
};

