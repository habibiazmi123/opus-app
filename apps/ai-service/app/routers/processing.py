from fastapi import APIRouter, BackgroundTasks, HTTPException
from app.models import VideoProcessRequest, VideoProcessResponse
from app.services.transcription import TranscriptionService
from app.services.analysis import AnalysisService
from app.services.visual import VisualAnalysisService
from app.services.clipping import ClippingService
import os
import uuid
import logging
from google import genai

router = APIRouter()
logger = logging.getLogger(__name__)

# Initialize service (model loading happens lazily)
transcription_service = TranscriptionService()
analysis_service = AnalysisService()
visual_service = VisualAnalysisService()
clipping_service = ClippingService()

async def run_processing_pipeline(job_id: str, video_url: str, project_id: str):
    try:
        logger.info(f"Starting processing for job {job_id}, project {project_id}")
        
        # 1. Download video (Mocking download for local file for now)
        # In a real scenario, we'd download from S3/URL to a temp file
        # For this MVP step, we assume video_url is a local path or accessible
        video_path = video_url 
        
        # Create temp directory for processing
        temp_dir = f"/tmp/opus/{job_id}"
        os.makedirs(temp_dir, exist_ok=True)
        audio_path = f"{temp_dir}/audio.wav"
        
        # 2. Extract Audio
        transcription_service.extract_audio(video_path, audio_path)
        
        # 3. Transcribe
        result = transcription_service.transcribe(audio_path)
        
        # 4. Diarize
        diarization_segments = transcription_service.diarize(audio_path)
        
        # 5. Merge
        final_result = transcription_service.merge_diarization(result, diarization_segments)
        
        logger.info(f"Transcription complete. Speakers found: {len(set(s['speaker'] for s in final_result.get('segments', []) if 'speaker' in s))}")

        # # 6. Analyze (NLP)
        # # We need the full text for analysis
        full_transcript = result['text']
        analysis_results = await analysis_service.analyze_transcript(full_transcript)
        
        logger.info(f"NLP Analysis complete. Found {len(analysis_results)} clips.")

        # # 7. Visual Analysis
        visual_results = visual_service.analyze_video(video_path)
        logger.info(f"Visual Analysis complete. Scenes: {len(visual_results['scenes'])}")

        # # 8. Generate Clips
        clips = clipping_service.generate_clips(final_result, analysis_results, visual_results)
        logger.info(f"Clip generation complete. Generated {len(clips)} clips.")
        
        # Return clips to API via webhook
        if clips:
            logger.info(f"Generated {len(clips)} clips. Sending to Backend API...")
            try:
                import requests
                from app.config import settings
                
                payload = {
                    "jobId": job_id,
                    "projectId": project_id,
                    "clips": clips
                }
                
                # Send to NestJS backend
                # Assuming the endpoint is POST /api/v1/jobs/:jobId/complete or similar
                # We'll use a generic internal endpoint for now
                webhook_url = f"{settings.API_URL}/internal/webhook/processing-complete"
                
                logger.info(f"Sending webhook to: {webhook_url}")
                response = requests.post(webhook_url, json=payload)
                
                if response.status_code in [200, 201]:
                    logger.info(f"Successfully sent clips to backend: {response.status_code}")
                else:
                    logger.error(f"Failed to send clips to backend: {response.status_code} - {response.text}")
                    
            except Exception as e:
                logger.error(f"Error sending webhook to backend: {str(e)}")
        else:
            logger.warning("No clips generated to send.")
        
    except Exception as e:
        logger.error(f"Processing failed for job {job_id}: {str(e)}")

@router.post("/process", response_model=VideoProcessResponse)
async def process_video(request: VideoProcessRequest, background_tasks: BackgroundTasks):
    job_id = str(uuid.uuid4())
    
    # Process in background
    background_tasks.add_task(run_processing_pipeline, job_id, request.video_url, request.project_id)
    
    return VideoProcessResponse(job_id=job_id, status="processing_started")
