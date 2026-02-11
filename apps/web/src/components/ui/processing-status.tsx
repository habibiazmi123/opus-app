import { cn, getStatusColor } from '@/lib/utils';
import { Loader2, CheckCircle2, AlertCircle, Clock } from 'lucide-react';

interface ProcessingStatusProps {
  status: string;
  progress?: number;
  message?: string;
  className?: string;
}

export function ProcessingStatus({
  status,
  progress = 0,
  message,
  className,
}: ProcessingStatusProps) {
  const steps = [
    { id: 'queuing', label: 'Queued', activeStatus: ['QUEUED'] },
    { id: 'downloading', label: 'Downloading', activeStatus: ['DOWNLOADING'] },
    { id: 'transcribing', label: 'Transcribing', activeStatus: ['TRANSCRIBING'] },
    { id: 'analyzing', label: 'Analyzing', activeStatus: ['ANALYZING'] },
    { id: 'rendering', label: 'Generating Clips', activeStatus: ['GENERATING_CLIPS', 'RENDERING'] },
  ];

  const currentStepIndex = steps.findIndex(step => 
    step.activeStatus.includes(status)
  );
  
  const isCompleted = status === 'COMPLETED';
  const isFailed = status === 'FAILED';

  if (isCompleted) {
    return (
      <div className={cn("flex items-center gap-2 text-green-500", className)}>
        <CheckCircle2 className="w-5 h-5" />
        <span className="font-medium">Processing Complete</span>
      </div>
    );
  }

  if (isFailed) {
    return (
      <div className={cn("flex items-center gap-2 text-red-500", className)}>
        <AlertCircle className="w-5 h-5" />
        <span className="font-medium">Processing Failed</span>
        {message && <span className="text-sm text-muted-foreground ml-2">({message})</span>}
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          <Loader2 className={cn("w-4 h-4 animate-spin", getStatusColor(status))} />
          <span className="font-medium truncate">
            {message || steps[currentStepIndex]?.label || 'Processing...'}
          </span>
        </div>
        <span className="text-muted-foreground">{progress}%</span>
      </div>

      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div 
          className={cn("h-full transition-all duration-300 ease-out", status === 'FAILED' ? 'bg-red-500' : 'bg-primary')}
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Steps Indicator (Optional - for detailed view) */}
      <div className="flex justify-between gap-1 pt-2">
        {steps.map((step, index) => {
          const isActive = index === currentStepIndex;
          const isPassed = index < currentStepIndex;
          
          return (
            <div key={step.id} className="flex flex-col items-center gap-1 flex-1">
              <div 
                className={cn(
                  "w-full h-1 rounded-full transition-colors",
                  isActive ? "bg-primary" : isPassed ? "bg-primary/50" : "bg-muted"
                )} 
              />
              <span className={cn(
                "text-[10px] uppercase tracking-wider font-medium text-center",
                isActive ? "text-primary" : "text-muted-foreground"
              )}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
