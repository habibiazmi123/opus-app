// import { apiClient } from '@/lib/api-client'; // Uncomment when backend is ready
import {
  type Project,
  type CreateProjectDto,
  type PaginatedResponse,
  SourceType,
  ProcessingStatus,
} from '@viralclip/shared';

// Mock data
const MOCK_PROJECT: Project = {
  id: 'mock-new-project',
  userId: 'u1',
  title: 'New Project',
  description: null,
  sourceType: SourceType.UPLOAD,
  sourceUrl: null,
  videoUrl: '',
  thumbnailUrl: null,
  duration: 0,
  status: ProcessingStatus.QUEUED,
  progress: 0,
  errorMessage: null,
  transcription: null,
  metadata: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const projectApi = {
  getAll: async (page = 1, pageSize = 10) => {
    // Fallback to empty list or mock data if backend not ready
    await delay(500);
    return {
      data: [],
      total: 0,
      page,
      pageSize,
      totalPages: 0,
    } as PaginatedResponse<Project>;
  },

  getById: async (id: string) => {
    // Logic: the component uses MOCK_PROJECT on catch, so we can just let it fail 
    // or return a mock here. Returning a mock is smoother.
    await delay(500);
    return { ...MOCK_PROJECT, id };
  },

  create: async (data: CreateProjectDto) => {
    await delay(1000);
    return { 
      ...MOCK_PROJECT, 
      id: `p-${Date.now()}`,
      title: data.title,
      sourceType: data.sourceType,
      sourceUrl: data.sourceUrl
    };
  },

  uploadVideo: async (_file: File, onProgress?: (progress: number) => void) => {
    // Simulate upload progress
    const totalSteps = 10;
    for (let i = 1; i <= totalSteps; i++) {
        await delay(200);
        onProgress?.(i * 10);
    }
    return { videoUrl: 'mock-url' };
  },

  delete: async (_id: string) => {
    await delay(500);
    return { success: true };
  },
};
