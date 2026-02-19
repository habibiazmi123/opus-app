'use client';

import { useState, useRef } from 'react';
import { Upload, X, FileVideo, Youtube } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { cn, formatFileSize } from '@/lib/utils';
import { SourceType } from '@viralclip/shared';
import { useRouter } from 'next/navigation';
import { youtubeUrlSchema, type YoutubeUrlSchema } from '@/lib/schemas';
import { useCreateProjectMutation, useUploadVideoMutation } from '@/hooks/use-projects';

interface VideoUploaderProps {
  onUploadStart?: () => void;
  onUploadComplete?: (projectId: string) => void;
  onUploadError?: (error: string) => void;
}

export function VideoUploader({
  onUploadStart,
  onUploadComplete,
  onUploadError,
}: VideoUploaderProps) {
  const router = useRouter();
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [activeTab, setActiveTab] = useState<'upload' | 'youtube'>('upload');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Mutations
  const createProjectMutation = useCreateProjectMutation({ navigateOnSuccess: false });
  const uploadVideoMutation = useUploadVideoMutation();

  const isUploading = createProjectMutation.isPending || uploadVideoMutation.isPending;

  // Form for YouTube URL
  const {
    register: registerYoutube,
    handleSubmit: handleSubmitYoutube,
    formState: { errors: youtubeErrors, isValid: isYoutubeValid },
    reset: resetYoutube,
  } = useForm<YoutubeUrlSchema>({
    resolver: zodResolver(youtubeUrlSchema),
    mode: 'onChange',
    defaultValues: {
      youtubeUrl: '',//'https://www.youtube.com/watch?v=fDfzSuZS7KU&pp=ugUHEgVlbi1VUw%3D%3D',
    },
  });

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const validateAndSetFile = (file: File) => {
    const validTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo'];
    const maxSize = 2 * 1024 * 1024 * 1024; // 2GB

    if (!validTypes.includes(file.type)) {
      onUploadError?.('Invalid file type. Please upload MP4, MOV, or AVI.');
      return;
    }

    if (file.size > maxSize) {
      onUploadError?.('File size exceeds 2GB limit.');
      return;
    }

    setFile(file);
  };

  const handleFileUpload = async () => {
    if (!file) return;

    onUploadStart?.();

    try {
      // Create project first
      const project = await createProjectMutation.mutateAsync({
        title: file.name,
        sourceType: SourceType.UPLOAD,
      });

      // Upload video
      await uploadVideoMutation.mutateAsync({
        projectId: project.id,
        file,
        onProgress: (progress) => {
          setUploadProgress(progress);
        },
      });

      onUploadComplete?.(project.id);
      router.push(`/dashboard/project/${project.id}`);
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      onUploadError?.(errorMessage);
      setUploadProgress(0);
    }
  };

  const onYoutubeSubmit = async (data: YoutubeUrlSchema) => {
    onUploadStart?.();
    
    try {
        const project = await createProjectMutation.mutateAsync({
            title: 'YouTube Video', // Backend should probably fetch title from URL
            sourceType: SourceType.YOUTUBE,
            sourceUrl: data.youtubeUrl,
          });

        onUploadComplete?.(project.id);
        router.push(`/dashboard/project/${project.id}`);
        resetYoutube();
    } catch (error) {
        console.error(error);
        const errorMessage = error instanceof Error ? error.message : 'Import failed';
        onUploadError?.(errorMessage);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Tabs */}
      <div className="flex mb-6 border-b border-border">
        <button
          className={cn(
            "px-6 py-3 text-sm font-medium border-b-2 transition-colors",
            activeTab === 'upload' 
              ? "border-primary text-primary" 
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
          onClick={() => setActiveTab('upload')}
        >
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4" />
            Upload File
          </div>
        </button>
        <button
          className={cn(
            "px-6 py-3 text-sm font-medium border-b-2 transition-colors",
            activeTab === 'youtube' 
              ? "border-red-500 text-red-500" 
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
          onClick={() => setActiveTab('youtube')}
        >
          <div className="flex items-center gap-2">
            <Youtube className="w-4 h-4" />
            YouTube Link
          </div>
        </button>
      </div>

      {/* Upload Tab */}
      {activeTab === 'upload' && (
        <div className="space-y-6">
          {!file ? (
            <div
              className={cn(
                "border-2 border-dashed rounded-xl p-12 text-center transition-colors cursor-pointer",
                isDragging 
                  ? "border-primary bg-primary/5" 
                  : "border-border hover:border-primary/50 hover:bg-muted/50"
              )}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".mp4,.mov,.avi"
                onChange={(e) => e.target.files?.[0] && validateAndSetFile(e.target.files[0])}
              />
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                <Upload className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Click or drag video to upload</h3>
              <p className="text-muted-foreground text-sm">
                MP4, MOV, or AVI (Max 2GB)
              </p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-xl p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                    <FileVideo className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-medium truncate max-w-[300px]">{file.name}</h4>
                    <p className="text-sm text-muted-foreground">{formatFileSize(file.size)}</p>
                  </div>
                </div>
                {!isUploading && (
                  <button
                    onClick={() => setFile(null)}
                    className="p-1 hover:bg-muted rounded-full text-muted-foreground"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>

              {isUploading ? (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-primary">Uploading...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary transition-all duration-300 ease-out"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              ) : (
                <button
                  onClick={handleFileUpload}
                  className="w-full py-2 bg-primary text-background font-semibold rounded-lg hover:bg-primary/90 transition-colors"
                >
                  Start Upload
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* YouTube Tab */}
      {activeTab === 'youtube' && (
        <form onSubmit={handleSubmitYoutube(onYoutubeSubmit)} className="space-y-6">
          <div className="space-y-2">
            <label htmlFor="youtube-url" className="text-sm font-medium">
              YouTube Video URL
            </label>
            <div className="flex gap-2">
              <input
                id="youtube-url"
                type="text"
                placeholder="https://www.youtube.com/watch?v=..."
                className={cn(
                    "flex-1 h-10 px-3 rounded-md border text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500",
                    youtubeErrors.youtubeUrl ? "border-red-500 bg-red-50 text-red-900 placeholder:text-red-300" : "border-input bg-background"
                )}
                {...registerYoutube('youtubeUrl')}
              />
              <button 
                type="submit"
                disabled={!isYoutubeValid || isUploading}
                className="px-4 py-2 bg-red-600 text-white font-medium rounded-md hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isUploading ? 'Importing...' : 'Import'}
              </button>
            </div>
            {youtubeErrors.youtubeUrl ? (
                <p className="text-sm text-red-500">{youtubeErrors.youtubeUrl.message}</p>
            ) : (
                <p className="text-xs text-muted-foreground">
                    Paste a link to a public YouTube video to import it directly.
                </p>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
