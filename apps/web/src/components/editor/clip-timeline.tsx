'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Play, Pause, Scissors } from 'lucide-react';

interface ClipTimelineProps {
  duration: number;
  startTime: number;
  endTime: number;
  currentTime: number;
  onSeek: (time: number) => void;
  onRangeChange: (start: number, end: number) => void;
  isPlaying: boolean;
  onPlayPause: () => void;
}

export function ClipTimeline({
  duration,
  startTime,
  endTime,
  currentTime,
  onSeek,
  onRangeChange,
  isPlaying,
  onPlayPause,
}: ClipTimelineProps) {
  const [isDragging, setIsDragging] = useState<'start' | 'end' | null>(null);

  const percent = (time: number) => Math.min(100, Math.max(0, (time / duration) * 100));

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const newTime = (x / rect.width) * duration;

    // Minimum clip duration check (e.g., 5 seconds)
    const minDuration = 5;

    if (isDragging === 'start') {
      const validStart = Math.min(newTime, endTime - minDuration);
      onRangeChange(validStart, endTime);
    } else {
      const validEnd = Math.max(newTime, startTime + minDuration);
      onRangeChange(startTime, validEnd);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(null);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const newTime = (x / rect.width) * duration;
    // Constrain seek to clip boundaries
    const constrainedTime = Math.max(startTime, Math.min(endTime, newTime));
    onSeek(constrainedTime);
  };

  return (
    <div className="bg-card border border-border p-4 rounded-xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={onPlayPause}
            className="p-2 rounded-lg bg-primary text-background hover:bg-primary/90 transition-colors"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </button>
          <div className="text-sm font-medium tabular-nums">
             {startTime.toFixed(1)}s - {endTime.toFixed(1)}s
          </div>
        </div>
        <div className="text-sm text-muted-foreground">
          Duration: {(endTime - startTime).toFixed(1)}s
        </div>
      </div>

      <div 
        className="relative h-12 bg-muted/30 rounded-lg cursor-pointer select-none"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={handleSeek}
      >
        {/* Full Timeline Background */}
        <div className="absolute inset-x-0 bottom-0 h-full overflow-hidden rounded-lg">
           {/* Placeholder for waveform if we had one */}
           <div className="w-full h-full opacity-20 bg-gradient-to-r from-gray-500/20 via-gray-500/40 to-gray-500/20" />
        </div>

        {/* Selected Range Overlay */}
        <div
          className="absolute top-0 bottom-0 bg-primary/20 border-x-2 border-primary"
          style={{
            left: `${percent(startTime)}%`,
            width: `${percent(endTime - startTime)}%`,
          }}
        >
          {/* Drag Handles */}
          <div
            className="absolute left-[-6px] top-1/2 -translate-y-1/2 w-4 h-8 bg-primary rounded cursor-ew-resize flex items-center justify-center z-10 hover:scale-110 transition-transform"
            onMouseDown={(e) => { e.stopPropagation(); setIsDragging('start'); }}
          >
            <div className="w-0.5 h-4 bg-background/50 rounded-full" />
          </div>
          <div
            className="absolute right-[-6px] top-1/2 -translate-y-1/2 w-4 h-8 bg-primary rounded cursor-ew-resize flex items-center justify-center z-10 hover:scale-110 transition-transform"
            onMouseDown={(e) => { e.stopPropagation(); setIsDragging('end'); }}
          >
            <div className="w-0.5 h-4 bg-background/50 rounded-full" />
          </div>
        </div>

        {/* Playhead */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-20 pointer-events-none transition-all duration-75"
          style={{ left: `${percent(currentTime)}%` }}
        >
          <div className="absolute top-0 -translate-x-1/2 -mt-1 w-2 h-2 bg-red-500 rounded-full shadow-sm" />
        </div>
      </div>
      
      <div className="flex justify-center text-xs text-muted-foreground">
        Use handles to trim clip duration
      </div>
    </div>
  );
}
