'use client';

import Link from 'next/link';
import { PlusCircle, Upload, Youtube } from 'lucide-react';

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Manage your projects and create new clips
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

      {/* Quick Start Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <button className="flex items-center gap-6 p-6 rounded-xl bg-card border border-border hover:border-primary/50 transition-all group text-left">
          <div className="w-16 h-16 rounded-lg bg-red-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Youtube className="w-8 h-8 text-red-500" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Paste YouTube Link</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Import a video directly from YouTube
            </p>
          </div>
        </button>

        <button className="flex items-center gap-6 p-6 rounded-xl bg-card border border-border hover:border-primary/50 transition-all group text-left">
          <div className="w-16 h-16 rounded-lg bg-blue-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Upload className="w-8 h-8 text-blue-500" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Upload Video File</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Supported formats: MP4, MOV, AVI (Max 2GB)
            </p>
          </div>
        </button>
      </div>

      {/* Recent Projects Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Recent Projects</h2>
          <Link href="/dashboard/projects" className="text-sm text-primary hover:underline">
            View all
          </Link>
        </div>

        {/* Empty State */}
        <div className="flex flex-col items-center justify-center py-16 rounded-xl border border-dashed border-border bg-muted/20">
          <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
            <Upload className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium">No projects yet</h3>
          <p className="text-muted-foreground mt-1 mb-6 text-center max-w-sm">
            Start by uploading a video or pasting a YouTube link to generate viral clips.
          </p>
          <Link
            href="/dashboard/new"
            className="px-4 py-2 rounded-lg bg-card border border-border hover:bg-muted transition-colors text-sm font-medium"
          >
            Create your first project
          </Link>
        </div>
      </div>
    </div>
  );
}
