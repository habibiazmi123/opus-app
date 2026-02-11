'use client';

import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { projectApi } from '@/lib/api/projects';
import { clipApi } from '@/lib/api/clips';
import { useSocket } from '@/hooks/use-socket';
import { ProcessingStatus } from '@/components/ui/processing-status';
import { VideoPlayer } from '@/components/video/video-player';
import { ClipCard } from '@/components/clips/clip-card';
import { Loader2, ArrowLeft, RefreshCw, Calendar, Clock } from 'lucide-react';
import Link from 'next/link';
import { formatDuration } from '@/lib/utils';

export default function ProjectPage() {
  const queryClient = useQueryClient();
  const params = useParams();
  const projectId = params.id as string;

  const { data: project, isLoading: isProjectLoading, refetch: refetchProject } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => projectApi.getById(projectId),
  });

  const { data: clips, isLoading: isClipsLoading, refetch: refetchClips } = useQuery({
    queryKey: ['project-clips', projectId],
    queryFn: () => clipApi.getByProjectId(projectId),
    enabled: !!project && project.status === 'COMPLETED',
  });

  // Real-time updates
  useSocket({
    projectId,
    onProcessingUpdate: (update) => {
      queryClient.setQueryData(['project', update.projectId], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          status: update.status,
          progress: update.progress,
          errorMessage: update.message || old.errorMessage,
        };
      });
    },
    onClipReady: (event) => {
      console.log('Clip ready:', event);
    },
  });

  if (isProjectLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="h-full flex flex-col items-center justify-center space-y-4">
        <h2 className="text-xl font-semibold">Project not found</h2>
        <Link href="/dashboard" className="text-primary hover:underline">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="space-y-4">
        <Link href="/dashboard" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Projects
        </Link>
        
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{project.title}</h1>
            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                {new Date(project.createdAt).toLocaleDateString()}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {formatDuration(project.duration)}
              </span>
              {project.status === 'COMPLETED' && (
                <span className="px-2 py-0.5 rounded-full bg-green-500/10 text-green-500 font-medium text-xs">
                  Completed
                </span>
              )}
            </div>
          </div>
          
          <button 
            onClick={() => { refetchProject(); refetchClips(); }}
            className="p-2 rounded-lg border border-border hover:bg-muted transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Video & Status */}
        <div className="lg:col-span-2 space-y-6">
          <VideoPlayer 
            src={project.videoUrl || undefined} 
            poster={project.thumbnailUrl || undefined}
            className="w-full shadow-2xl ring-1 ring-border"
          />

          {project.status !== 'COMPLETED' && (
            <div className="p-6 rounded-xl border border-border bg-card">
              <h3 className="font-semibold mb-4">Processing Status</h3>
              <ProcessingStatus 
                status={project.status} 
                progress={project.progress} 
                message={project.errorMessage || undefined}
              />
            </div>
          )}
        </div>

        {/* Right Column: Key Info (metadata) */}
        <div className="space-y-6">
          <div className="p-6 rounded-xl border border-border bg-card">
            <h3 className="font-semibold mb-4">Project Details</h3>
            <div className="space-y-4 text-sm">
              <div className="flex justify-between py-2 border-b border-border/50">
                <span className="text-muted-foreground">Source</span>
                <span className="font-medium">{project.sourceType}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border/50">
                <span className="text-muted-foreground">Duration</span>
                <span className="font-medium">{formatDuration(project.duration)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border/50">
                <span className="text-muted-foreground">Clips Generated</span>
                <span className="font-medium">{clips?.length || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Clips Section */}
      {project.status === 'COMPLETED' && (
        <div className="space-y-6 pt-8 border-t border-border">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Viral Clips Generated ({clips?.length || 0})</h2>
            {/* Filter controls could go here */}
          </div>

          {isClipsLoading ? (
             <div className="flex items-center justify-center py-12">
               <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
             </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {clips?.map((clip) => (
                <ClipCard key={clip.id} clip={clip} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
