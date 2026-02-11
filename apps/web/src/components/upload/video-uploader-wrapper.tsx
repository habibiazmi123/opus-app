'use client';

import { VideoUploader } from './video-uploader';

export function VideoUploaderWrapper() {
  return (
    <VideoUploader 
      onUploadStart={() => console.log('Started')} 
      onUploadComplete={(id) => console.log('Completed', id)} 
    />
  );
}
