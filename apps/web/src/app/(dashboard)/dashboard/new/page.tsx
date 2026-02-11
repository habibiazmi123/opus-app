export default function NewProjectPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">New Project</h1>
        <p className="text-muted-foreground">
          Upload a video or paste a YouTube link to get started. 
          We&apos;ll analyze it and generate viral clips for you.
        </p>
      </div>

      <div className="p-8 rounded-xl border border-border bg-card/50 backdrop-blur-sm shadow-sm">
        {/* We use a client wrapper for the uploader since it uses browser APIs */}
        <div className="mt-4">
           {/* Client component will be mounted here */}
           <ClientUploaderWrapper />
        </div>
      </div>
      
      {/* Tips Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
        <div className="space-y-2">
          <h3 className="font-semibold text-sm">💡 Best Results</h3>
          <p className="text-sm text-muted-foreground">
            Podcasts, interviews, and educational content work best. 
            Aim for videos with clear speech.
          </p>
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold text-sm">⏱️ Processing Time</h3>
          <p className="text-sm text-muted-foreground">
            A 30-minute video typically takes 5-10 minutes to process. 
            We&apos;ll notify you when it&apos;s ready.
          </p>
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold text-sm">📈 Virality Score</h3>
          <p className="text-sm text-muted-foreground">
            Our AI analyzes hooks, engagement, and sentiment to rank clips 
            by potential virality.
          </p>
        </div>
      </div>
    </div>
  );
}

// Importing the actual uploader dynamically to avoid SSR issues if any 
// (though VideoUploader uses 'use client' so simple import is fine too)
import { VideoUploader } from '@/components/upload/video-uploader';

function ClientUploaderWrapper() {
  return (
    <VideoUploader 
      onUploadStart={() => console.log('Started')} 
      onUploadComplete={(id) => console.log('Completed', id)} 
    />
  );
}
