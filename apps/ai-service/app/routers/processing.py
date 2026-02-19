from app.config import settings
from fastapi import APIRouter, BackgroundTasks, HTTPException
from app.models import VideoProcessRequest, VideoProcessResponse, JobStatusResponse
from app.services.transcription import TranscriptionService
from app.services.analysis import AnalysisService
from app.services.visual import VisualAnalysisService
from app.services.clipping import ClippingService
import uuid
import logging
import redis
import os
from app.services.storage import StorageService
import asyncio
import requests

router = APIRouter()
logger = logging.getLogger(__name__)

# Initialize service (model loading happens lazily)
transcription_service = TranscriptionService()
analysis_service = AnalysisService()
visual_service = VisualAnalysisService()
clipping_service = ClippingService()
storage_service = StorageService()

# Initialize Redis client
redis_client = redis.Redis(
    host=settings.REDIS_HOST,
    port=settings.REDIS_PORT,
    db=0,
    decode_responses=True
)

def update_job_status(job_id: str, status: str = None, progress: int = None, message: str = None, error: str = None):
    """Helper to update job status in Redis"""
    key = f"job:{job_id}"
    updates = {}
    if status is not None:
        updates["status"] = status
    if progress is not None:
        updates["progress"] = progress
    if message is not None:
        updates["message"] = message
    if error is not None:
        updates["error"] = error
    
    if updates:
        # We use Mapping for hset
        # Ensure all values are strings or compatible
        redis_client.hset(key, mapping={k: str(v) if v is not None else "" for k, v in updates.items()})
        # Set expiry for job data (e.g., 24 hours)
        redis_client.expire(key, 86400)

async def run_processing_pipeline(job_id: str, video_url: str, project_id: str):
    try:
        logger.info(f"Starting processing for job {job_id}, project {project_id}")
        
        # Create temp directory for processing
        temp_dir = f"/tmp/opus/{job_id}"
        os.makedirs(temp_dir, exist_ok=True)
        
        # 1. Download video
        update_job_status(job_id, status="DOWNLOADING", progress=20, message="Downloading video...")
        
        # Determine local video path
        # Try to get extension from URL or default to .mp4
        ext = os.path.splitext(video_url)[1]
        if not ext:
            ext = ".mp4"
        video_path = f"{temp_dir}/input{ext}"
        
        try:
            # Check if it's a YouTube URL
            if "youtube.com" in video_url or "youtu.be" in video_url:
                logger.info(f"Downloading YouTube video from {video_url}")
                import yt_dlp
                
                ydl_opts = {
                    'format': 'bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/best[height<=720][ext=mp4]/best[height<=720]',
                    'outtmpl': f'{temp_dir}/input.%(ext)s',
                    'noplaylist': True,
                }
                
                with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                    ydl.download([video_url])
                
                # Find the downloaded file
                files = os.listdir(temp_dir)
                video_files = [f for f in files if f.startswith("input.")]
                if video_files:
                    video_path = os.path.join(temp_dir, video_files[0])
                else:
                    raise Exception("Failed to find downloaded YouTube video")
                    
            elif video_url.startswith("http"):
                # Direct HTTP download
                logger.info(f"Downloading video from {video_url} to {video_path}")
                response = requests.get(video_url, stream=True)
                response.raise_for_status()
                with open(video_path, 'wb') as f:
                    for chunk in response.iter_content(chunk_size=8192):
                        f.write(chunk)
            elif os.path.exists(video_url):
                # Handle local file path (for dev/testing)
                import shutil
                shutil.copy(video_url, video_path)
            else:
                raise ValueError(f"Invalid video URL or path: {video_url}")
                
        except Exception as e:
            logger.error(f"Failed to download video: {e}")
            raise e
        audio_path = f"{temp_dir}/audio.wav"
        
        # 2. Extract Audio
        update_job_status(job_id, status="TRANSCRIBING", progress=20, message="Extracting audio...")
        await asyncio.to_thread(transcription_service.extract_audio, video_path, audio_path)
        
        # 3. Transcribe
        update_job_status(job_id, progress=40, message="Transcribing audio...")
        result = await asyncio.to_thread(transcription_service.transcribe, audio_path)
        
        # 4. Diarize
        update_job_status(job_id, progress=40, message="Diarizing speakers...")
        diarization_segments = await asyncio.to_thread(transcription_service.diarize, audio_path)
        
        # 5. Merge
        update_job_status(job_id, progress=40, message="Merging transcripts...")
        final_result = await asyncio.to_thread(transcription_service.merge_diarization, result, diarization_segments)
        
        logger.info(f"Transcription complete. Speakers found: {len(set(s['speaker'] for s in final_result.get('segments', []) if 'speaker' in s))}")

        # # 6. Analyze (NLP)
        update_job_status(job_id, status="ANALYZING", progress=60, message="Analyzing content for virality...")
        
        # # We need the full text for analysis
        full_transcript = result['text']
        analysis_results = await analysis_service.analyze_transcript(full_transcript)
        
        logger.info(f"NLP Analysis complete. Found {len(analysis_results)} clips.")

        # # 7. Visual Analysis
        update_job_status(job_id, status="ANALYZING", progress=60, message="Analyzing visual scenes...")
        
        visual_results = await asyncio.to_thread(visual_service.analyze_video, video_path)
        logger.info(f"Visual Analysis complete. Scenes: {len(visual_results['scenes'])}")

        # # 8. Generate Clips
        update_job_status(job_id, status="GENERATING_CLIPS", progress=80, message="Generating final clips...")
        
        clips = await asyncio.to_thread(clipping_service.generate_clips, final_result, analysis_results, visual_results)
        logger.info(f"Clip generation complete. Generated {len(clips)} clips.")

        # 9. Upload Clips to S3
        update_job_status(job_id, status="UPLOADING", progress=80, message="Uploading clips...")
        
        processed_clips = []
        for clip in clips:
            try:
                # Render Clip
                # Returns local paths to mp4 and jpg
                clip_video_path, clip_thumb_path = await asyncio.to_thread(
                    clipping_service.render_clip, video_path, clip, temp_dir,
                    face_data=visual_results.get('face_timestamps', [])
                )
                
                # Upload Video
                if clip_video_path and os.path.exists(clip_video_path):
                    filename = os.path.basename(clip_video_path)
                    s3_key = f"{project_id}/{job_id}/{filename}"
                    public_url = await asyncio.to_thread(
                        storage_service.upload_file,
                        clip_video_path, 
                        settings.MINIO_BUCKET_CLIPS, 
                        s3_key,
                        'video/mp4'
                    )
                    clip['videoUrl'] = public_url
                
                # Upload Thumbnail
                if clip_thumb_path and os.path.exists(clip_thumb_path):
                    thumb_filename = os.path.basename(clip_thumb_path)
                    thumb_key = f"{project_id}/{job_id}/{thumb_filename}"
                    thumb_url = await asyncio.to_thread(
                        storage_service.upload_file,
                        clip_thumb_path, 
                        settings.MINIO_BUCKET_THUMBNAILS, 
                        thumb_key,
                        'image/jpeg'
                    )
                    clip['thumbnailUrl'] = thumb_url
                    
                processed_clips.append(clip)
            except Exception as e:
                logger.error(f"Failed to process clip {clip.get('title')}: {e}")
                # Continue with other clips
        
        # Return clips to API via webhook
        update_job_status(job_id, status="COMPLETED", progress=100, message="Processing complete")

        if processed_clips:
            logger.info(f"Generated {len(processed_clips)} clips. Sending to Backend API...")
            try:
                from app.config import settings as app_settings
                
                payload = {
                    "jobId": job_id,
                    "projectId": project_id,
                    "clips": processed_clips
                }
                
                # Send to NestJS backend
                webhook_url = f"{app_settings.API_URL}/internal/webhook/processing-complete"
                
                logger.info(f"Sending webhook to: {webhook_url}")
                # Run blocking request in thread
                response = await asyncio.to_thread(requests.post, webhook_url, json=payload)
                
                if response.status_code in [200, 201]:
                    logger.info(f"Successfully sent clips to backend: {response.status_code}")
                else:
                    logger.error(f"Failed to send clips to backend: {response.status_code} - {response.text}")
                    update_job_status(job_id, message="Completed but failed to send results webhook")
                    
            except Exception as e:
                logger.error(f"Error sending webhook to backend: {str(e)}")
                update_job_status(job_id, message=f"Completed but webhook error: {str(e)}")
        else:
            logger.warning("No clips generated to send.")
            update_job_status(job_id, message="Completed with no clips generated")
        
    except Exception as e:
        logger.error(f"Processing failed for job {job_id}: {str(e)}")
        update_job_status(job_id, status="FAILED", error=str(e), message="Processing failed")

@router.post("/process", response_model=VideoProcessResponse)
async def process_video(request: VideoProcessRequest, background_tasks: BackgroundTasks):
    job_id = str(uuid.uuid4())
    
    # Initialize job status in Redis
    initial_status = {
        "job_id": job_id,
        "status": "QUEUED",
        "progress": 0,
        "message": "Job queued for processing",
        "error": ""
    }
    # Using hset for hash
    redis_client.hset(f"job:{job_id}", mapping={k: str(v) for k, v in initial_status.items()})
    redis_client.expire(f"job:{job_id}", 86400) # 24h expire
    
    # Process in background
    background_tasks.add_task(run_processing_pipeline, job_id, request.video_url, request.project_id)
    
    return VideoProcessResponse(job_id=job_id, status="processing_started")

@router.get("/process/{job_id}", response_model=JobStatusResponse)
async def get_job_status(job_id: str):
    key = f"job:{job_id}"
    if not redis_client.exists(key):
        raise HTTPException(status_code=404, detail="Job not found")
    
    job_data = redis_client.hgetall(key)
    
    # Convert progress back to int
    progress = 0
    if "progress" in job_data and job_data["progress"]:
        try:
            progress = int(job_data["progress"])
        except ValueError:
            progress = 0

    return JobStatusResponse(
        job_id=job_data.get("job_id", job_id),
        status=job_data.get("status", "UNKNOWN"),
        progress=progress,
        message=job_data.get("message"),
        error=job_data.get("error"),
        source_video_url=job_data.get("source_video_url")
    )
