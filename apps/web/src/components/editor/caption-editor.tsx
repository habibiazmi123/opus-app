'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Edit2, Check, X } from 'lucide-react';
import type { TranscriptSegment } from '@viralclip/shared';

interface CaptionEditorProps {
  captions: TranscriptSegment[];
  currentTime: number;
  onUpdateCaption: (index: number, newText: string) => void;
  onSeek: (time: number) => void;
}

export function CaptionEditor({
  captions,
  currentTime,
  onUpdateCaption,
  onSeek,
}: CaptionEditorProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [tempText, setTempText] = useState('');

  const handleStartEdit = (index: number, text: string) => {
    setEditingIndex(index);
    setTempText(text);
  };

  const handleSave = (index: number) => {
    onUpdateCaption(index, tempText);
    setEditingIndex(null);
  };

  const handleCancel = () => {
    setEditingIndex(null);
    setTempText('');
  };

  return (
    <div className="h-full flex flex-col bg-card border border-border rounded-xl overflow-hidden">
      <div className="p-4 border-b border-border font-semibold flex items-center justify-between">
        <h3>Captions</h3>
        <span className="text-xs text-muted-foreground">{captions.length} segments</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {captions.map((segment, index) => {
          const isActive = currentTime >= segment.start && currentTime <= segment.end;
          const isEditing = editingIndex === index;

          return (
            <div
              key={index}
              className={cn(
                "p-3 rounded-lg transition-colors border text-sm",
                isActive ? "bg-primary/10 border-primary/50" : "bg-muted/30 border-transparent hover:bg-muted/50",
                isEditing && "ring-2 ring-primary bg-background"
              )}
            >
              <div className="flex items-center justify-between mb-1">
                <div 
                  className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors"
                  onClick={() => onSeek(segment.start)}
                >
                  <span className="text-xs font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                    {segment.start.toFixed(1)}s - {segment.end.toFixed(1)}s
                  </span>
                  {isActive && (
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  )}
                </div>
                
                {!isEditing && (
                  <button
                    onClick={() => handleStartEdit(index, segment.text)}
                    className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="space-y-2">
                  <textarea
                    autoFocus
                    value={tempText}
                    onChange={(e) => setTempText(e.target.value)}
                    className="w-full p-2 rounded border border-border bg-background text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary"
                    rows={2}
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={handleCancel}
                      className="p-1 hover:bg-muted rounded text-red-500"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleSave(index)}
                      className="p-1 hover:bg-muted rounded text-green-500"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <p 
                  className="cursor-pointer"
                  onClick={() => onSeek(segment.start)}
                >
                  {segment.text}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
