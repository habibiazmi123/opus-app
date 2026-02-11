// User types
export interface User {
  id: string;
  email: string;
  name: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserDto {
  email: string;
  name?: string;
  password: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

// Project types
export const SourceType = {
  UPLOAD: 'UPLOAD',
  YOUTUBE: 'YOUTUBE',
} as const;

export type SourceType = typeof SourceType[keyof typeof SourceType];

export const ProcessingStatus = {
  QUEUED: 'QUEUED',
  DOWNLOADING: 'DOWNLOADING',
  TRANSCRIBING: 'TRANSCRIBING',
  ANALYZING: 'ANALYZING',
  GENERATING_CLIPS: 'GENERATING_CLIPS',
  RENDERING: 'RENDERING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
} as const;

export type ProcessingStatus = typeof ProcessingStatus[keyof typeof ProcessingStatus];

export interface Project {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  sourceType: SourceType;
  sourceUrl: string | null;
  videoUrl: string;
  thumbnailUrl: string | null;
  duration: number;
  status: ProcessingStatus;
  progress: number;
  errorMessage: string | null;
  transcription: any | null;
  metadata: any | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateProjectDto {
  title: string;
  description?: string;
  sourceType: SourceType;
  sourceUrl?: string;
}

export interface UpdateProjectDto {
  title?: string;
  description?: string;
}

// Clip types
export const AspectRatio = {
  VERTICAL_9_16: 'VERTICAL_9_16',
  SQUARE_1_1: 'SQUARE_1_1',
  HORIZONTAL_16_9: 'HORIZONTAL_16_9',
} as const;

export type AspectRatio = typeof AspectRatio[keyof typeof AspectRatio];

export interface Clip {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  startTime: number;
  endTime: number;
  duration: number;
  videoUrl: string;
  thumbnailUrl: string;
  aspectRatio: AspectRatio;
  viralityScore: number;
  hookScore: number;
  sentimentScore: number;
  engagementScore: number;
  transcript: string;
  keywords: string[];
  topics: string[];
  speakers: string[];
  captions: any;
  isEdited: boolean;
  customCaption: string | null;
  published: boolean;
  publishedTo: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateClipDto {
  title?: string;
  description?: string;
  customCaption?: string;
  isEdited?: boolean;
}

// AI Service types
export interface TranscriptWord {
  word: string;
  start: number;
  end: number;
  confidence: number;
}

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
  speaker: string;
  words: TranscriptWord[];
}

export interface TranscriptionResult {
  transcript: TranscriptSegment[];
  language: string;
  duration: number;
  speakers: string[];
}

export interface SentimentAnalysis {
  polarity: number;
  subjectivity: number;
  emotion: string;
}

export interface ClipCandidate {
  startTime: number;
  endTime: number;
  duration: number;
  transcript: string;
  viralityScore: number;
  hookScore: number;
  sentimentScore: number;
  engagementScore: number;
  topics: string[];
  keywords: string[];
  speakers: string[];
}

// WebSocket events
export interface ProcessingUpdate {
  projectId: string;
  status: ProcessingStatus;
  progress: number;
  message: string;
}

export interface ClipReadyEvent {
  clipId: string;
  thumbnailUrl: string;
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
