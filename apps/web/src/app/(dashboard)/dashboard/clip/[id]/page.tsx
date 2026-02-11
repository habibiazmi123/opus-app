'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { clipApi } from '@/lib/api/clips';
import { VideoPlayer } from '@/components/video/video-player';
import { ClipTimeline } from '@/components/editor/clip-timeline';
import { CaptionEditor } from '@/components/editor/caption-editor';
import { ArrowLeft, Save, Download, Share2, Loader2, LayoutTemplate } from 'lucide-react';
import Link from 'next/link';
import type { Clip, TranscriptSegment } from '@viralclip/shared';

// Mock data including transcript segments
const MOCK_CLIP: Clip & { transcriptSegments: TranscriptSegment[] } = {
  id: 'c1', projectId: 'mock-1', title: 'Top Secret Revealed', description: null,
  startTime: 10, endTime: 40, duration: 30, videoUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', thumbnailUrl: '', 
  aspectRatio: 'VERTICAL_9_16' as any, viralityScore: 95, hookScore: 90, sentimentScore: 0.8, engagementScore: 0.9,
  transcript: '...', keywords: [], topics: [], speakers: [], 
  captions: {}, isEdited: false, customCaption: null, published: false, publishedTo: [],
  createdAt: new Date(), updatedAt: new Date(),
  transcriptSegments: [
    { start: 10, end: 15, text: "The biggest secret to scaling is not what you think.", speaker: "Alex", words: [] },
    { start: 15, end: 20, text: "Most people focus on the product, but it's the distribution.", speaker: "Alex", words: [] },
    { start: 20, end: 25, text: "If you can't distribute, you can't sell.", speaker: "Alex", words: [] },
    { start: 25, end: 30, text: "So focus on building your audience first.", speaker: "Alex", words: [] },
    { start: 30, end: 35, text: "That's the leverage point.", speaker: "Alex", words: [] },
    { start: 35, end: 40, text: "Build the audience, then sell the product.", speaker: "Alex", words: [] },
  ]
};

export default function ClipEditorPage() {
  const params = useParams();
  const router = useRouter();
  const clipId = params.id as string;

  const { data: clip, isLoading } = useQuery({
    queryKey: ['clip', clipId],
    queryFn: () => clipApi.getById(clipId).catch(() => MOCK_CLIP),
  });

  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Editor state
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [localCaptions, setLocalCaptions] = useState<TranscriptSegment[]>([]);

  useEffect(() => {
    if (clip) {
      setStart(clip.startTime);
      setEnd(clip.endTime);
      setCurrentTime(clip.startTime);
      // Determine captions type safely
      const segments = (clip as any).transcriptSegments || []; 
      setLocalCaptions(segments);
    }
  }, [clip]);

  if (isLoading || !clip) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // const handleTimeUpdate = (time: number) => {
  //   setCurrentTime(time);
  //   // Loop if hits end of clip range
  //   if (time >= end) {
  //     setCurrentTime(start);
  //   }
  // };

  const handleUpdateCaption = (index: number, newText: string) => {
    const updated = [...localCaptions];
    updated[index] = { ...updated[index], text: newText };
    setLocalCaptions(updated);
  };

  const handleSave = async () => {
    // In real app, call API
    console.log('Saving clip...', { start, end, captions: localCaptions });
    router.push(`/dashboard/project/${clip.projectId}`);
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col p-4 md:p-6 gap-6">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Link 
            href={`/dashboard/project/${clip.projectId}`}
            className="p-2 hover:bg-muted rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold">{clip.title}</h1>
            <p className="text-xs text-muted-foreground font-mono">
              {clip.aspectRatio} • {clip.viralityScore} Virality Score
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button className="p-2 hover:bg-muted rounded-lg text-muted-foreground transition-colors" title="Change Layout">
            <LayoutTemplate className="w-5 h-5" />
          </button>
          <div className="h-6 w-px bg-border mx-2" />
          <button className="px-4 py-2 hover:bg-muted rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
            <Share2 className="w-4 h-4" />
            Share
          </button>
          <button className="px-4 py-2 hover:bg-muted rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export
          </button>
          <button 
            onClick={handleSave}
            className="px-4 py-2 bg-primary text-background rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save Changes
          </button>
        </div>
      </div>

      {/* Main Processor */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-0">
        
        {/* Left: Preview & Timeline */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="flex-1 bg-black rounded-2xl flex items-center justify-center relative overflow-hidden shadow-2xl">
             {/* Aspect Ratio Container */}
             <div className="relative h-[90%] aspect-[9/16] bg-gray-900 rounded-lg overflow-hidden border border-white/10">
               {/* Video Overlay Layer */}
               <VideoPlayer 
                  src={clip.videoUrl}
                  className="w-full h-full object-cover"
                  autoPlay={false}
               />
               
               {/* Caption Overlay Preview */}
               <div className="absolute bottom-20 left-4 right-4 text-center pointer-events-none">
                 {localCaptions.map((seg, i) => {
                   const isActive = currentTime >= seg.start && currentTime <= seg.end;
                   if (!isActive) return null;
                   return (
                     <span key={i} className="inline-block bg-black/60 text-white px-2 py-1 rounded text-lg font-bold shadow-lg backdrop-blur-sm">
                       {seg.text}
                     </span>
                   )
                 })}
               </div>
             </div>
          </div>

          <div className="shrink-0">
             <ClipTimeline 
               duration={clip.duration + 20} // Show context
               startTime={start}
               endTime={end}
               currentTime={currentTime}
               onSeek={setCurrentTime}
               onRangeChange={(s, e) => { setStart(s); setEnd(e); }}
               isPlaying={isPlaying}
               onPlayPause={() => setIsPlaying(!isPlaying)}
             />
          </div>
        </div>

        {/* Right: Tools & Captions */}
        <div className="flex flex-col gap-4 min-h-0">
          <CaptionEditor 
            captions={localCaptions}
            currentTime={currentTime}
            onUpdateCaption={handleUpdateCaption}
            onSeek={setCurrentTime}
          />
        </div>
      </div>
    </div>
  );
}
