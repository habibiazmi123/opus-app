from tabnanny import verbose
import whisper
import ffmpeg
import torch
from app.config import settings
import logging

logger = logging.getLogger(__name__)

class TranscriptionService:
    def __init__(self):
        self.model = None

    def load_model(self):
        if self.model is None:
            logger.info(f"Loading Whisper model: {settings.WHISPER_MODEL} on {settings.DEVICE}")
            self.model = whisper.load_model(settings.WHISPER_MODEL, device=settings.DEVICE)
            logger.info("Whisper model loaded successfully")

    def extract_audio(self, video_path: str, audio_path: str):
        """Extract audio from video file using ffmpeg."""
        try:
            logger.info(f"Extracting audio from {video_path} to {audio_path}")
            (
                ffmpeg
                .input(video_path)
                .output(audio_path, acodec='pcm_s16le', ac=1, ar='16k')
                .overwrite_output()
                .run(capture_stdout=True, capture_stderr=True)
            )
            return True
        except ffmpeg.Error as e:
            logger.error(f"FFmpeg error: {e.stderr.decode('utf8')}")
            raise RuntimeError(f"Failed to extract audio: {e.stderr.decode('utf8')}")

    def transcribe(self, audio_path: str):
        """Transcribe audio file using Whisper."""
        self.load_model()
        
        logger.info(f"Transcribing audio: {audio_path}")
        result = self.model.transcribe(audio_path, word_timestamps=True, verbose=True)
        return result

    def diarize(self, audio_path: str):
        """Perform speaker diarization using pyannote.audio."""
        if not settings.HF_TOKEN:
            logger.warning("HF_TOKEN not set, skipping diarization")
            return []

        try:
            logger.info("Loading pyannote pipeline...")
            from pyannote.audio import Pipeline
            pipeline = Pipeline.from_pretrained(
                "pyannote/speaker-diarization-3.1",
                token=settings.HF_TOKEN
            )
            
            if settings.DEVICE == "cuda":
                pipeline.to(torch.device("cuda"))

            logger.info(f"Diarizing audio: {audio_path}")
            diarization = pipeline(audio_path)

            segments = []
            for turn, _, speaker in diarization.itertracks(yield_label=True):
                segments.append({
                    "start": turn.start,
                    "end": turn.end,
                    "speaker": speaker
                })
            return segments
        except Exception as e:
            logger.warning(f"Diarization skipped (non-critical error): {str(e)}")
            return []

    def merge_diarization(self, transcript_result: dict, diarization_segments: list):
        """Merge transcript segments with speaker labels."""
        if not diarization_segments:
            return transcript_result

        segments = transcript_result.get('segments', [])
        for segment in segments:
            seg_start = segment['start']
            seg_end = segment['end']
            
            # Find overlapping diarization segments
            overlaps = []
            for diag_seg in diarization_segments:
                overlap_start = max(seg_start, diag_seg['start'])
                overlap_end = min(seg_end, diag_seg['end'])
                duration = max(0, overlap_end - overlap_start)
                if duration > 0:
                    overlaps.append((duration, diag_seg['speaker']))
            
            # Assign speaker with max overlap
            if overlaps:
                # Sort by duration desc
                overlaps.sort(key=lambda x: x[0], reverse=True)
                segment['speaker'] = overlaps[0][1]
            else:
                segment['speaker'] = "UNKNOWN"
        
        return transcript_result
