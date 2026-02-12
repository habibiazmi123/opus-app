import logging
import numpy as np
from rapidfuzz import fuzz

logger = logging.getLogger(__name__)

class ClippingService:
    def generate_clips(self, transcript_result: dict, analysis_results: list, visual_results: dict):
        """
        Combine transcript, NLP analysis, and visual analysis to generate final clip candidates.
        """
        clips = []
        transcript_segments = transcript_result.get('segments', [])
        
        for item in analysis_results:
            try:
                # 1. Map text to timestamps
                start_time, end_time = self._find_timestamps(
                    item.get('start_text', ''),
                    item.get('end_text', ''),
                    transcript_segments
                )
                
                if start_time is None or end_time is None:
                    logger.warning(f"Could not find timestamps for clip: {item.get('start_text')[:30]}...")
                    continue
                
                # 2. Calculate crop coordinates
                crop_coords = self._calculate_crop(
                    start_time, 
                    end_time, 
                    visual_results.get('face_timestamps', [])
                )
                
                clips.append({
                    "start_time": start_time,
                    "end_time": end_time,
                    "title": item.get('explanation', 'Untitled Clip'),
                    "score": item.get('score', 0),
                    "topics": item.get('topics', []),
                    "video_crop": crop_coords
                })
                
            except Exception as e:
                logger.error(f"Error generating clip: {str(e)}")
                continue
                
        return clips

    def _find_timestamps(self, start_text: str, end_text: str, segments: list):
        """
        Find start/end timestamps by fuzzy matching text in segments.
        """
        start_time = None
        end_time = None
        
        # Normalize text
        start_text = start_text.lower().strip()
        end_text = end_text.lower().strip()
        
        # Helper to find best matching segment
        def find_best_match(query_text, search_segments):
            best_score = 0
            best_seg = None
            
            for seg in search_segments:
                seg_text = seg['text'].lower()
                # Use partial_ratio to find if query is inside segment
                score = fuzz.partial_ratio(query_text, seg_text)
                
                if score > best_score:
                    best_score = score
                    best_seg = seg
            
            # Threshold for accepting a match (80% similarity)
            if best_score > 70: 
                return best_seg
            return None

        # 1. Find start segment
        start_seg = find_best_match(start_text, segments)
        if start_seg:
            start_time = start_seg['start']
            
        # 2. Find end segment (search from start)
        if start_time is not None:
            # Filter segments that start after the found start_time
            remaining_segments = [s for s in segments if s['start'] >= start_time]
            end_seg = find_best_match(end_text, remaining_segments)
            
            if end_seg:
                end_time = end_seg['end']
        
        return start_time, end_time

    def _calculate_crop(self, start: float, end: float, face_data: list):
        """
        Calculate 9:16 crop coordinates based on face positions.
        Returns {x, y, w, h} normalized (0-1).
        """
        relevant_faces = [
            f['box'] for f in face_data 
            if start <= f['timestamp'] <= end
        ]
        
        if not relevant_faces:
            # Default center crop
            # Logic: Center of 16:9 frame is 0.5. 
            # 9:16 crop width relative to 16:9 width is ~0.316.
            # So x start is 0.5 - (0.316 / 2) = 0.5 - 0.158 = 0.342
            target_w = 0.316
            return {"x": 0.342, "y": 0.0, "w": target_w, "h": 1.0}
            
        # Average face position (x center)
        avg_x = np.mean([f['x'] + f['w']/2 for f in relevant_faces])
        
        target_w = 0.316
        target_h = 1.0
        
        # Center crop around avg_x
        x = avg_x - (target_w / 2)
        
        # Clamp to bounds
        x = max(0.0, min(1.0 - target_w, x))
        
        return {
            "x": x,
            "y": 0.0,
            "w": target_w,
            "h": target_h
        }
