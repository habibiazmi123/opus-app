'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Clip, AspectRatio } from '@viralclip/shared';
import { Play, Download, Trash2, Edit } from 'lucide-react';
import { cn, formatDuration } from '@/lib/utils';
import { clipApi } from '@/lib/api/clips';

interface ClipCardProps {
  clip: Clip;
  onDelete?: () => void;
}

export function ClipCard({ clip, onDelete }: ClipCardProps) {
  const getAspectRatioClass = (ratio: AspectRatio) => {
    switch (ratio) {
      case 'VERTICAL_9_16': return 'aspect-[9/16]';
      case 'SQUARE_1_1': return 'aspect-square';
      case 'HORIZONTAL_16_9': return 'aspect-video';
      default: return 'aspect-[9/16]';
    }
  };

  const getViralityColor = (score: number) => {
    if (score >= 90) return 'bg-green-500 text-white';
    if (score >= 70) return 'bg-yellow-500 text-black';
    return 'bg-muted text-muted-foreground';
  };

  return (
    <div className="group relative bg-card rounded-xl overflow-hidden border border-border hover:border-primary/50 transition-all hover:shadow-xl">
      {/* Thumbnail Area */}
      <div className={cn("relative bg-black w-full", getAspectRatioClass(clip.aspectRatio))}>
        {/* We would use Next/Image here but need remote patterns config */}
        {/* For now using a plain img with placeholder fallbacks */}
        <div className="absolute inset-0 bg-muted/20" />
        
        {clip.thumbnailUrl && (
          <img 
            src={clip.thumbnailUrl} 
            alt={clip.title}
            className="w-full h-full object-cover"
          />
        )}
        
        {/* Overlay */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
          <Link 
            href={`/dashboard/clip/${clip.id}`}
            className="p-3 rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/40 transition-colors text-white"
          >
            <Play className="w-6 h-6 ml-1" />
          </Link>
        </div>

        {/* Badges */}
        <div className="absolute top-2 left-2 flex gap-2">
          <div className={cn("px-2 py-0.5 rounded-full text-xs font-bold", getViralityColor(clip.viralityScore))}>
            {clip.viralityScore} Viral
          </div>
        </div>

        <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/60 text-white text-xs font-medium">
          {formatDuration(clip.duration)}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <div>
          <h3 className="font-semibold line-clamp-1 group-hover:text-primary transition-colors">
            {clip.title}
          </h3>
          <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
            {clip.description || clip.transcript}
          </p>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border">
          <div className="flex gap-1">
            {clip.keywords.slice(0, 2).map((keyword) => (
              <span key={keyword} className="px-1.5 py-0.5 rounded bg-muted text-[10px] text-muted-foreground">
                #{keyword}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button 
              className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              title="Download"
            >
              <Download className="w-4 h-4" />
            </button>
            <Link
              href={`/dashboard/clip/${clip.id}`}
              className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              title="Edit"
            >
              <Edit className="w-4 h-4" />
            </Link>
            {onDelete && (
              <button 
                onClick={onDelete}
                className="p-1.5 rounded hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
