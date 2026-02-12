import asyncio
from google import genai
from app.config import settings
import logging
import json

logger = logging.getLogger(__name__)

class AnalysisService:
    def __init__(self):
        if settings.GEMINI_API_KEY:
            self.client = genai.Client(api_key=settings.GEMINI_API_KEY)
            self.model_name = 'models/gemini-flash-latest'
        else:
            logger.warning("GEMINI_API_KEY not set, NLP analysis will be limited")
            self.client = None
            self.model_name = None

    async def analyze_transcript(self, transcript_text: str):
        """
        Analyze transcript to find viral hooks, topics, and sentiment using Gemini.
        Returns a list of potential clips with scores.
        """
        if not self.client:
            logger.warning("Skipping AI analysis due to missing API key")
            return []

        prompt = f"""
        Analyze the following video transcript and identify 3-5 potential short clips (30-60 seconds) that satisfy these criteria:
        1.  **Viral Potential**: High likelihood of engagement on TikTok/Reels/Shorts.
        2.  **Strong Hook**: Starts with an attention-grabbing sentence.
        3.  **Coherent**: Standalone segment that makes sense without context.

        Transcript:
        "{transcript_text[:15000]}"  # Truncate to avoid token limits if necessary

        Return ONLY a raw JSON array (no markdown formatting) with this structure:
        [
            {{
                "start_text": "text where clip starts",
                "end_text": "text where clip ends",
                "explanation": "why this is viral",
                "score": 85 (0-100),
                "topics": ["topic1", "topic2"]
            }}
        ]
        """

        try:
            logger.info(f"Sending transcript to Gemini ({self.model_name}) for analysis...")
            
            # Run blocking API call in thread
            response = await asyncio.to_thread(
                self.client.models.generate_content,
                model=self.model_name,
                contents=prompt
            )
            result_text = response.text.strip()
            
            # Clean up potential markdown code blocks
            if result_text.startswith("```json"):
                result_text = result_text[7:]
            if result_text.endswith("```"):
                result_text = result_text[:-3]
                
            analysis_results = json.loads(result_text)
            logger.info(f"Gemini identified {len(analysis_results)} potential clips")
            return analysis_results
        except Exception as e:
            logger.error(f"AI Analysis failed: {str(e)}")
            return []
