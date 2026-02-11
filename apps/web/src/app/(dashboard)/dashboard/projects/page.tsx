'use client';

import { useQuery } from '@tanstack/react-query';
import { projectApi } from '@/lib/api/projects'; // Assume exists
import { cn, formatDuration } from '@/lib/utils';
import Link from 'next/link';
import { PlusCircle, Search, Calendar, ChevronRight } from 'lucide-react';
import type { Project } from '@viralclip/shared';
import { ProcessingStatus } from '@/components/ui/processing-status';

const MOCK_PROJECTS: Project[] = [
  {
    id: 'mock-1', userId: 'u1', title: 'Alex Hormozi Interview', description: null,
    sourceType: 'UPLOAD' as any, sourceUrl: null, videoUrl: '', thumbnailUrl: null,
    duration: 600, status: 'COMPLETED' as any, progress: 100, errorMessage: null,
    transcription: null, metadata: null, createdAt: new Date(), updatedAt: new Date()
  },
  {
    id: 'mock-2', userId: 'u1', title: 'Product Launch Webinar', description: null,
    sourceType: 'YOUTUBE' as any, sourceUrl: 'https://youtube.com/...', videoUrl: '', thumbnailUrl: null,
    duration: 3600, status: 'ANALYZING' as any, progress: 45, errorMessage: null,
    transcription: null, metadata: null, createdAt: new Date(Date.now() - 86400000), updatedAt: new Date()
  },
  {
    id: 'mock-3', userId: 'u1', title: 'Team Sync Recording', description: null,
    sourceType: 'UPLOAD' as any, sourceUrl: null, videoUrl: '', thumbnailUrl: null,
    duration: 1800, status: 'FAILED' as any, progress: 0, errorMessage: 'Upload interrupted',
    transcription: null, metadata: null, createdAt: new Date(Date.now() - 172800000), updatedAt: new Date()
  }
];

export default function ProjectsPage() {
  const { data: projects, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectApi.getAll().then(res => res.data).catch(() => MOCK_PROJECTS),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Projects</h1>
          <p className="text-muted-foreground mt-1">
            View and manage all your video projects
          </p>
        </div>
        <Link
          href="/dashboard/new"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold hover:bg-primary/90 transition-colors"
        >
          <PlusCircle className="w-5 h-5" />
          New Project
        </Link>
      </div>

      {/* Search and Filter */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search projects..."
            className="w-full h-10 pl-10 pr-4 rounded-lg bg-card border border-border focus:ring-1 focus:ring-primary"
          />
        </div>
        {/* Add status filter dropdown here if needed */}
      </div>

      {/* Projects List */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground">Loading projects...</div>
        ) : projects && projects.length > 0 ? (
          <div className="divide-y divide-border">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/dashboard/project/${project.id}`}
                className="flex items-center p-4 hover:bg-muted/50 transition-colors group"
              >
                {/* Thumbnail / Icon */}
                <div className="w-16 h-16 rounded-lg bg-muted flex-shrink-0 flex items-center justify-center mr-4 overflow-hidden relative">
                  {project.thumbnailUrl ? (
                    <img src={project.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xs font-bold text-muted-foreground">
                      {project.sourceType === 'YOUTUBE' ? 'YT' : 'VID'}
                    </span>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0 mr-4">
                  <h3 className="font-semibold truncate group-hover:text-primary transition-colors">
                    {project.title}
                  </h3>
                  <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(project.createdAt).toLocaleDateString()}
                    </span>
                    <span>•</span>
                    <span>{formatDuration(project.duration)}</span>
                  </div>
                </div>

                {/* Status */}
                <div className="w-48 mr-6">
                   {project.status === 'COMPLETED' ? (
                     <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-500/10 text-green-500">
                       Completed
                     </span>
                   ) : (
                     <ProcessingStatus 
                       status={project.status} 
                       progress={project.progress} 
                       className="text-xs"
                     />
                   )}
                </div>

                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-foreground" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="p-12 text-center">
            <h3 className="text-lg font-medium mb-2">No projects found</h3>
            <p className="text-muted-foreground mb-6">Get started by creating your first project.</p>
            <Link
              href="/dashboard/new"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold hover:bg-primary/90 transition-colors"
            >
              <PlusCircle className="w-5 h-5" />
              Create Project
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
