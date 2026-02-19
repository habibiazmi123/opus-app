import logging
import difflib
from rapidfuzz import fuzz
import ffmpeg
import os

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
                # Calculate 9:16 crop using actual video dimensions
                crop_coords = self._calculate_crop(
                    start_time, end_time,
                    visual_results.get('face_timestamps', []),
                    source_width=None,  # Will use default 16:9 assumption
                    source_height=None
                )
                
                # 3. Extract word-level segments for captions
                word_segments = self._extract_word_segments(
                    start_time, end_time, transcript_segments
                )
                
                clips.append({
                    "start_time": start_time,
                    "end_time": end_time,
                    "title": item.get('explanation', 'Untitled Clip'),
                    "score": item.get('score', 0),
                    "topics": item.get('topics', []),
                    "video_crop": crop_coords,
                    "word_segments": word_segments
                })
                
            except Exception as e:
                logger.error(f"Error generating clip: {str(e)}")
                continue
                
        return clips

    # Instagram Reels resolution
    OUTPUT_WIDTH = 1080
    OUTPUT_HEIGHT = 1920

    def render_clip(self, video_path: str, clip_data: dict, output_dir: str, 
                     transcript_segments: list = None, face_data: list = None):
        """
        Render the clip using ffmpeg: trim, crop to 9:16, scale to 1080x1920,
        and burn word-synced ASS captions in a single pass.
        Returns path to generated video and thumbnail.
        """
        try:
            start = clip_data['start_time']
            end = clip_data['end_time']
            duration = end - start
            
            # Output filenames
            safe_title = "".join([c for c in clip_data['title'] if c.isalnum() or c in (' ', '-', '_')]).strip().replace(' ', '_')[:50]
            if not safe_title:
                safe_title = f"clip_{int(start)}_{int(end)}"
                
            output_filename = f"{safe_title}.mp4"
            output_path = os.path.join(output_dir, output_filename)
            thumb_filename = f"{safe_title}.jpg"
            thumb_path = os.path.join(output_dir, thumb_filename)
            
            # Create output dir if needed
            os.makedirs(output_dir, exist_ok=True)
            
            # Probe input to get actual dimensions
            probe = ffmpeg.probe(video_path)
            video_stream = next((stream for stream in probe['streams'] if stream['codec_type'] == 'video'), None)
            width = int(video_stream['width'])
            height = int(video_stream['height'])
            
            logger.info(f"Source video: {width}x{height}")
            
            # Recalculate crop with actual video dimensions and face data
            if face_data is not None:
                crop = self._calculate_crop(
                    start, end, face_data,
                    source_width=width, source_height=height
                )
                logger.info(f"Recalculated crop with {len(face_data)} face detections: x={crop['x']:.3f} w={crop['w']:.3f}")
            else:
                # Fallback to pre-computed crop
                crop = clip_data['video_crop']
                logger.info(f"Using pre-computed crop: x={crop['x']:.3f} w={crop['w']:.3f}")
            
            # Calculate crop parameters in pixels
            crop_w = int(crop['w'] * width)
            crop_h = int(crop['h'] * height)
            crop_x = int(crop['x'] * width)
            crop_y = int(crop['y'] * height)
            
            logger.info(f"Crop pixels: x={crop_x}, y={crop_y}, w={crop_w}, h={crop_h}")
            
            # Prepare word segments for captions
            word_segs = clip_data.get('word_segments', [])
            if not word_segs and transcript_segments:
                word_segs = self._extract_word_segments(start, end, transcript_segments)
            
            # Generate ASS subtitle file if we have words
            ass_path = None
            if word_segs:
                ass_path = self._generate_captions_ass(
                    word_segs, start, output_dir, safe_title
                )
                logger.info(f"Generated ASS captions: {ass_path}")
            
            # Input stream — use input seeking for speed
            stream = ffmpeg.input(video_path, ss=start, t=duration)
            
            # Video filter chain: crop -> scale -> reset PTS -> burn captions
            video = (
                stream.video
                .crop(crop_x, crop_y, crop_w, crop_h)
                .filter('scale', self.OUTPUT_WIDTH, self.OUTPUT_HEIGHT,
                        force_original_aspect_ratio='decrease')
                .filter('pad', self.OUTPUT_WIDTH, self.OUTPUT_HEIGHT,
                        '(ow-iw)/2', '(oh-ih)/2')
                .filter('setpts', 'PTS-STARTPTS')  # Reset video PTS to 0 for subtitle sync
            )
            
            # Burn ASS captions onto video
            if ass_path and os.path.exists(ass_path):
                video = video.filter('ass', ass_path)
            
            # Reset audio PTS to match video
            audio = stream.audio.filter('asetpts', 'PTS-STARTPTS')
            
            out = ffmpeg.output(
                video, audio, output_path,
                vcodec='libx264', crf=18, preset='slow',
                acodec='aac', audio_bitrate='192k',
                strict='experimental'
            )
            out.run(overwrite_output=True, capture_stdout=True, capture_stderr=True)
            
            # Generate Thumbnail at full resolution
            thumb_time = duration / 2
            (
                ffmpeg
                .input(output_path, ss=thumb_time)
                .filter('scale', self.OUTPUT_WIDTH, self.OUTPUT_HEIGHT)
                .output(thumb_path, vframes=1, qscale=2)
                .run(overwrite_output=True, capture_stdout=True, capture_stderr=True)
            )
            
            return output_path, thumb_path
            
        except ffmpeg.Error as e:
            logger.error(f"FFmpeg error: {e.stderr.decode('utf8')}")
            raise e
        except Exception as e:
            logger.error(f"Render error: {str(e)}")
            raise e

    def _generate_captions_ass(self, word_segments: list, clip_start: float,
                                output_dir: str, filename_base: str):
        """
        Generate ASS subtitle file with viral-style word-by-word captions.
        - Active word: yellow, 120% scale with pop animation
        - Inactive words: white, normal scale
        - Dark semi-transparent background box (BorderStyle=3)
        - Bold font, centered at bottom
        """
        if not word_segments:
            return None
        
        ass_path = os.path.join(output_dir, f"{filename_base}.ass")
        
        ass_header = f"""[Script Info]
Title: Auto Captions
ScriptType: v4.00+
PlayResX: {self.OUTPUT_WIDTH}
PlayResY: {self.OUTPUT_HEIGHT}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial Black,60,&H00FFFFFF,&H000000FF,&H00000000,&HB4000000,-1,0,0,0,100,100,0,0,3,4,0,2,40,40,250,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
        
        # Group words into phrases of 4
        phrases = []
        current_phrase = []
        for i, w in enumerate(word_segments):
            current_phrase.append(w)
            if len(current_phrase) >= 4 or i == len(word_segments) - 1:
                phrases.append(current_phrase)
                current_phrase = []
        
        # Generate dialogue events
        events = []
        
        for phrase in phrases:
            if not phrase:
                continue
            
            # For each word in the phrase, create a dialogue line where
            # the active word is highlighted yellow with scale pop
            for word_idx, active_word in enumerate(phrase):
                word_start = active_word['start'] - clip_start
                word_end = active_word['end'] - clip_start
                
                word_start = max(0, word_start)
                word_end = max(word_start + 0.05, word_end)
                
                # Build text with inline overrides
                text_parts = []
                for j, w in enumerate(phrase):
                    word_text = w['word'].upper()
                    if j == word_idx:
                        # Active: yellow + scale pop 120% -> 100%
                        text_parts.append(
                            r"{\c&H00FFFF&\fscx120\fscy120\t(0,150,\fscx100\fscy100)}"
                            + word_text
                            + r"{\r}"
                        )
                    else:
                        # Inactive: white
                        text_parts.append(
                            r"{\c&HFFFFFF&}"
                            + word_text
                            + r"{\r}"
                        )
                
                line_text = " ".join(text_parts)
                
                start_ts = self._seconds_to_ass_time(word_start)
                end_ts = self._seconds_to_ass_time(word_end)
                
                events.append(
                    f"Dialogue: 0,{start_ts},{end_ts},Default,,0,0,0,,{line_text}"
                )
        
        # Write ASS file
        with open(ass_path, 'w', encoding='utf-8') as f:
            f.write(ass_header)
            f.write("\n".join(events))
            f.write("\n")
        
        logger.info(f"Generated {len(events)} caption events for {len(phrases)} phrases")
        return ass_path

    @staticmethod
    def _seconds_to_ass_time(seconds: float) -> str:
        """Convert seconds to ASS timestamp format: H:MM:SS.cc"""
        hours = int(seconds // 3600)
        minutes = int((seconds % 3600) // 60)
        secs = int(seconds % 60)
        centiseconds = int((seconds % 1) * 100)
        return f"{hours}:{minutes:02d}:{secs:02d}.{centiseconds:02d}"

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

    def _calculate_crop(self, start: float, end: float, face_data: list,
                         source_width: int = None, source_height: int = None):
        """
        Calculate 9:16 crop coordinates centered on the speaker's face.
        Uses weighted median for robust centering and dynamic crop width.
        Returns {x, y, w, h} normalized (0-1).
        """
        # Compute crop width from actual video dimensions
        if source_width and source_height:
            # 9:16 output: crop_pixel_w = source_height * 9 / 16
            # Normalized: crop_w_norm = (source_height * 9 / 16) / source_width
            target_w_norm = (source_height * 9 / 16) / source_width
            target_w_norm = min(target_w_norm, 1.0)  # Can't exceed frame
        else:
            # Default for 16:9 source (1920x1080)
            # crop_pixel_w = 1080 * 9/16 = 607.5
            # target_w_norm = 607.5 / 1920 ≈ 0.316
            target_w_norm = 0.316
        
        # Filter face detections within clip time range
        relevant = [
            f for f in face_data 
            if start <= f['timestamp'] <= end
        ]
        
        if not relevant:
            # Default: center crop
            return {
                "x": max(0.0, 0.5 - (target_w_norm / 2)), 
                "y": 0.0, 
                "w": target_w_norm, 
                "h": 1.0
            }
        
        # Compute weighted median of face center X positions
        # Weighted median is more robust than EMA (ignores outliers)
        face_positions = []
        weights = []
        
        for f in relevant:
            box = f['box']
            face_cx = box['x'] + box['w'] / 2
            weight = f.get('area', box['w'] * box['h']) * f.get('score', 0.5)
            face_positions.append(face_cx)
            weights.append(weight)
        
        # Weighted median calculation
        median_x = self._weighted_median(face_positions, weights)
        
        # Center crop on face with padding
        # Keep face within center 60% of crop (not at edges)
        # This means face_cx should be between crop_x + 0.2*crop_w and crop_x + 0.8*crop_w
        x = median_x - (target_w_norm / 2)
        x = max(0.0, min(1.0 - target_w_norm, x))
        
        return {
            "x": x,
            "y": 0.0,
            "w": target_w_norm,
            "h": 1.0
        }

    @staticmethod
    def _weighted_median(values: list, weights: list) -> float:
        """Compute weighted median of values."""
        if not values:
            return 0.5
        if len(values) == 1:
            return values[0]
        
        # Sort by value, keeping weights aligned
        pairs = sorted(zip(values, weights), key=lambda p: p[0])
        values_sorted = [p[0] for p in pairs]
        weights_sorted = [p[1] for p in pairs]
        
        total_weight = sum(weights_sorted)
        if total_weight == 0:
            return values_sorted[len(values_sorted) // 2]
        
        cumulative = 0
        for i, (v, w) in enumerate(zip(values_sorted, weights_sorted)):
            cumulative += w
            if cumulative >= total_weight / 2:
                return v
        
        return values_sorted[-1]

    def _extract_word_segments(self, start_time: float, end_time: float, segments: list):
        """
        Extract word-level timestamps from transcript segments within a clip's time range.
        Corrects word spellings using segment-level text.
        Returns list of {word, start, end} dicts.
        """
        words = []
        for seg in segments:
            seg_text = seg.get('text', '').strip()
            seg_words = seg.get('words', [])
            
            # Correct word spellings using segment text
            corrected_words = self._correct_word_spellings(seg_words, seg_text)
            
            for w in corrected_words:
                w_start = w.get('start', 0)
                w_end = w.get('end', 0)
                word_text = w.get('word', '').strip()
                
                # Include words that overlap with clip range
                if w_end >= start_time and w_start <= end_time and word_text:
                    words.append({
                        "word": word_text,
                        "start": w_start,
                        "end": w_end
                    })
        
        # Sort by start time
        words.sort(key=lambda w: w['start'])
        return words

    @staticmethod
    def _correct_word_spellings(word_list: list, segment_text: str) -> list:
        """
        Fix word-level typos using the more accurate segment-level text.
        Whisper's segment text is often more accurate than individual word tokens.
        Uses difflib to align and replace misspelled words.
        """
        if not word_list or not segment_text:
            return word_list
        
        # Split segment text into reference words
        ref_words = segment_text.split()
        word_tokens = [w.get('word', '').strip() for w in word_list]
        
        if not ref_words or not word_tokens:
            return word_list
        
        # Use SequenceMatcher to align word tokens with reference words
        matcher = difflib.SequenceMatcher(None, 
            [w.lower() for w in word_tokens],
            [w.lower() for w in ref_words]
        )
        
        corrected = list(word_list)  # shallow copy
        
        for op, i1, i2, j1, j2 in matcher.get_opcodes():
            if op == 'equal':
                # Words match — keep original but use reference case/spelling
                for i, j in zip(range(i1, i2), range(j1, j2)):
                    corrected[i] = {**corrected[i], 'word': ref_words[j]}
            elif op == 'replace' and (i2 - i1) == (j2 - j1):
                # Same count — 1:1 replacement with correct spelling
                for i, j in zip(range(i1, i2), range(j1, j2)):
                    corrected[i] = {**corrected[i], 'word': ref_words[j]}
            # For insert/delete mismatches, keep original words
            # (timestamps wouldn't match anyway)
        
        return corrected
