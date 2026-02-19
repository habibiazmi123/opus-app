"""
Test script for all AI services using sample_video.mp4.
Runs each service sequentially, printing detailed results.

Usage:
    cd apps/ai-service
    python test_services.py
"""

import os
import sys
import json
import asyncio
import time
import tempfile
import shutil

# Ensure the app package is importable
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# ─── Configuration ───────────────────────────────────────────────────────────
VIDEO_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sample_video.mp4")
OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "test_output")

def separator(title: str):
    print(f"\n{'='*70}")
    print(f"  {title}")
    print(f"{'='*70}\n")

def print_json(data, max_items=None):
    """Pretty-print JSON data, optionally limiting array items."""
    if isinstance(data, list) and max_items and len(data) > max_items:
        print(json.dumps(data[:max_items], indent=2, default=str))
        print(f"  ... and {len(data) - max_items} more items")
    else:
        print(json.dumps(data, indent=2, default=str))


# ═══════════════════════════════════════════════════════════════════════════════
# TEST 1: TranscriptionService
# ═══════════════════════════════════════════════════════════════════════════════
def test_transcription_service():
    separator("TEST 1: TranscriptionService")
    from app.services.transcription import TranscriptionService

    svc = TranscriptionService()

    # --- 1a. Extract Audio ---
    print("📦 Step 1a: Extracting audio from video...")
    audio_path = os.path.join(OUTPUT_DIR, "test_audio.wav")
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    start = time.time()
    svc.extract_audio(VIDEO_PATH, audio_path)
    elapsed = time.time() - start

    file_size_mb = os.path.getsize(audio_path) / (1024 * 1024)
    print(f"  ✅ Audio extracted in {elapsed:.1f}s")
    print(f"  📁 Output: {audio_path}")
    print(f"  📏 Size: {file_size_mb:.1f} MB\n")

    # --- 1b. Transcribe ---
    print("🎙️  Step 1b: Transcribing audio with Whisper...")
    start = time.time()
    result = svc.transcribe(audio_path)
    elapsed = time.time() - start

    full_text = result.get("text", "")
    segments = result.get("segments", [])

    print(f"  ✅ Transcription complete in {elapsed:.1f}s")
    print(f"  📝 Full text length: {len(full_text)} chars")
    print(f"  🔢 Total segments: {len(segments)}")
    print(f"\n  📄 Full transcript (first 500 chars):")
    print(f"  {full_text[:500]}{'...' if len(full_text) > 500 else ''}\n")

    print(f"  📊 First 5 segments:")
    for i, seg in enumerate(segments[:5]):
        print(f"    [{seg['start']:.1f}s - {seg['end']:.1f}s] {seg['text'].strip()}")

    print(f"\n{'─'*70}")
    return result, audio_path


# ═══════════════════════════════════════════════════════════════════════════════
# TEST 2: VisualAnalysisService
# ═══════════════════════════════════════════════════════════════════════════════
def test_visual_analysis_service():
    separator("TEST 2: VisualAnalysisService")
    from app.services.visual import VisualAnalysisService

    svc = VisualAnalysisService()

    # --- 2a. Scene Detection ---
    print("🎬 Step 2a: Detecting scenes...")
    start = time.time()
    scenes = svc.detect_scenes(VIDEO_PATH)
    elapsed = time.time() - start

    print(f"  ✅ Scene detection complete in {elapsed:.1f}s")
    print(f"  🔢 Total scenes: {len(scenes)}")
    if scenes:
        print(f"\n  📊 Scene list (first 10):")
        for i, scene in enumerate(scenes[:10]):
            duration = scene['end'] - scene['start']
            print(f"    Scene {i+1}: [{scene['start']:.1f}s - {scene['end']:.1f}s] ({duration:.1f}s)")

    # --- 2b. Face Detection ---
    print(f"\n👤 Step 2b: Detecting faces (sampling every 30 frames)...")
    start = time.time()
    faces = svc.detect_faces(VIDEO_PATH, sample_rate=30)
    elapsed = time.time() - start

    print(f"  ✅ Face detection complete in {elapsed:.1f}s")
    print(f"  🔢 Total face detections: {len(faces)}")
    if faces:
        print(f"\n  📊 First 5 face detections:")
        for i, face in enumerate(faces[:5]):
            box = face['box']
            area = face.get('area', 0)
            print(f"    @{face['timestamp']:.1f}s | score={face['score']:.2f} | area={area:.4f} | "
                  f"box(x={box['x']:.3f}, y={box['y']:.3f}, w={box['w']:.3f}, h={box['h']:.3f})")

    visual_result = {
        "scenes": scenes,
        "face_timestamps": faces
    }

    print(f"\n{'─'*70}")
    return visual_result


# ═══════════════════════════════════════════════════════════════════════════════
# TEST 3: AnalysisService
# ═══════════════════════════════════════════════════════════════════════════════
def test_analysis_service(transcript_result: dict):
    separator("TEST 3: AnalysisService (Gemini)")
    from app.services.analysis import AnalysisService

    svc = AnalysisService()

    if not svc.client:
        print("  ⚠️  GEMINI_API_KEY not set — skipping AI analysis")
        print("  ℹ️  Set GEMINI_API_KEY in .env to enable this test")
        print(f"\n{'─'*70}")
        return []

    transcript_text = transcript_result.get("text", "")
    print(f"🤖 Analyzing transcript ({len(transcript_text)} chars) with Gemini...")

    start = time.time()
    analysis = asyncio.run(svc.analyze_transcript(transcript_text))
    elapsed = time.time() - start

    print(f"  ✅ Analysis complete in {elapsed:.1f}s")
    print(f"  🔢 Potential clips identified: {len(analysis)}")

    if analysis:
        print(f"\n  📊 Clip candidates:")
        for i, clip in enumerate(analysis):
            print(f"\n    Clip {i+1}:")
            print(f"      Score: {clip.get('score', 'N/A')}")
            print(f"      Topics: {clip.get('topics', [])}")
            print(f"      Explanation: {clip.get('explanation', 'N/A')}")
            start_text = clip.get('start_text', '')
            print(f"      Start text: \"{start_text[:80]}{'...' if len(start_text) > 80 else ''}\"")
            end_text = clip.get('end_text', '')
            print(f"      End text: \"{end_text[:80]}{'...' if len(end_text) > 80 else ''}\"")

    print(f"\n{'─'*70}")
    return analysis


# ═══════════════════════════════════════════════════════════════════════════════
# TEST 4: ClippingService
# ═══════════════════════════════════════════════════════════════════════════════
def test_clipping_service(transcript_result: dict, analysis_results: list, visual_results: dict):
    separator("TEST 4: ClippingService")
    from app.services.clipping import ClippingService

    svc = ClippingService()

    # --- 4a. Generate Clips ---
    if not analysis_results:
        print("  ⚠️  No analysis results available (Gemini was skipped)")
        print("  ℹ️  Creating a synthetic test clip from the first 30s of the video\n")

        # Create a fallback synthetic clip
        segments = transcript_result.get("segments", [])
        if len(segments) >= 2:
            analysis_results = [{
                "start_text": segments[0].get("text", "").strip(),
                "end_text": segments[min(len(segments) - 1, 10)].get("text", "").strip(),
                "explanation": "Synthetic test clip (first portion of video)",
                "score": 50,
                "topics": ["test"]
            }]
        else:
            print("  ❌ Not enough transcript segments to create synthetic clip")
            print(f"\n{'─'*70}")
            return []

    print("✂️  Step 4a: Generating clip candidates...")
    start = time.time()
    clips = svc.generate_clips(transcript_result, analysis_results, visual_results)
    elapsed = time.time() - start

    print(f"  ✅ Clip generation complete in {elapsed:.1f}s")
    print(f"  🔢 Total clips generated: {len(clips)}")

    if clips:
        print(f"\n  📊 Generated clips:")
        for i, clip in enumerate(clips):
            duration = clip['end_time'] - clip['start_time']
            crop = clip['video_crop']
            print(f"\n    Clip {i+1}:")
            print(f"      Time: [{clip['start_time']:.1f}s - {clip['end_time']:.1f}s] ({duration:.1f}s)")
            print(f"      Title: {clip['title']}")
            print(f"      Score: {clip['score']}")
            print(f"      Topics: {clip['topics']}")
            print(f"      Crop: x={crop['x']:.3f}, y={crop['y']:.3f}, w={crop['w']:.3f}, h={crop['h']:.3f}")
            word_count = len(clip.get('word_segments', []))
            print(f"      Caption words: {word_count}")

    # --- 4b. Render first clip ---
    if clips:
        print(f"\n🎥 Step 4b: Rendering first clip with FFmpeg...")
        clip_output_dir = os.path.join(OUTPUT_DIR, "clips")
        os.makedirs(clip_output_dir, exist_ok=True)

        start = time.time()
        try:
            transcript_segs = transcript_result.get('segments', [])
            face_data = visual_results.get('face_timestamps', [])
            video_path, thumb_path = svc.render_clip(
                VIDEO_PATH, clips[0], clip_output_dir,
                transcript_segments=transcript_segs,
                face_data=face_data
            )
            elapsed = time.time() - start

            video_size_mb = os.path.getsize(video_path) / (1024 * 1024)
            thumb_size_kb = os.path.getsize(thumb_path) / 1024

            # Probe output resolution
            import ffmpeg as ffprobe_mod
            probe_out = ffprobe_mod.probe(video_path)
            out_stream = next((s for s in probe_out['streams'] if s['codec_type'] == 'video'), None)
            res_w = out_stream['width'] if out_stream else '?'
            res_h = out_stream['height'] if out_stream else '?'

            print(f"  ✅ Clip rendered in {elapsed:.1f}s")
            print(f"  📐 Resolution: {res_w}x{res_h} (Instagram Reels ready)")
            print(f"  🎬 Video: {video_path} ({video_size_mb:.1f} MB)")
            print(f"  🖼️  Thumbnail: {thumb_path} ({thumb_size_kb:.1f} KB)")

            word_count = len(clips[0].get('word_segments', []))
            ass_path = video_path.replace('.mp4', '.ass')
            if os.path.exists(ass_path):
                print(f"  💬 Captions: {word_count} words, ASS file: {ass_path}")
            elif word_count > 0:
                print(f"  💬 Captions: {word_count} words (ASS not found)")
            else:
                print(f"  ⚠️  No captions (word timestamps may be missing)")
        except Exception as e:
            elapsed = time.time() - start
            print(f"  ❌ Render failed after {elapsed:.1f}s: {str(e)}")

    print(f"\n{'─'*70}")
    return clips


# ═══════════════════════════════════════════════════════════════════════════════
# TEST 5: StorageService
# ═══════════════════════════════════════════════════════════════════════════════
def test_storage_service():
    separator("TEST 5: StorageService")
    from app.services.storage import StorageService

    print("☁️  Testing StorageService instantiation...")
    try:
        svc = StorageService()
        print("  ✅ StorageService instantiated successfully")
        print(f"  ℹ️  Configured endpoint: {svc.s3_client._endpoint.host}")
        print(f"\n  ⚠️  Skipping upload/download tests (requires running MinIO)")
        print(f"  ℹ️  To test fully, ensure MinIO is running and accessible")
    except Exception as e:
        print(f"  ❌ StorageService instantiation failed: {str(e)}")
        print(f"  ℹ️  This is expected if MinIO is not configured")

    print(f"\n{'─'*70}")


# ═══════════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════════
def main():
    print("\n" + "╔" + "═"*68 + "╗")
    print("║" + "  AI Service — Full Service Test Suite".center(68) + "║")
    print("╚" + "═"*68 + "╝")

    # Validate video exists
    if not os.path.exists(VIDEO_PATH):
        print(f"\n❌ Sample video not found: {VIDEO_PATH}")
        print("   Place a video file at apps/ai-service/sample_video.mp4")
        sys.exit(1)

    video_size_mb = os.path.getsize(VIDEO_PATH) / (1024 * 1024)
    print(f"\n📹 Using video: {VIDEO_PATH}")
    print(f"📏 Video size: {video_size_mb:.1f} MB")
    print(f"📂 Output dir: {OUTPUT_DIR}")

    os.makedirs(OUTPUT_DIR, exist_ok=True)
    overall_start = time.time()

    # ── Run tests in pipeline order ──
    # 1. Transcription
    transcript_result, audio_path = test_transcription_service()

    # 2. Visual Analysis
    visual_result = test_visual_analysis_service()

    # 3. AI Analysis (requires Gemini key)
    analysis_results = test_analysis_service(transcript_result)

    # 4. Clipping (combines all previous results)
    clips = test_clipping_service(transcript_result, analysis_results, visual_result)

    # 5. Storage (standalone)
    test_storage_service()

    # ── Summary ──
    total_time = time.time() - overall_start
    separator("SUMMARY")
    print(f"  ⏱️  Total time: {total_time:.1f}s")
    print(f"  📝 Transcript segments: {len(transcript_result.get('segments', []))}")
    print(f"  🎬 Scenes detected: {len(visual_result.get('scenes', []))}")
    print(f"  👤 Face detections: {len(visual_result.get('face_timestamps', []))}")
    print(f"  🤖 AI clip candidates: {len(analysis_results)}")
    print(f"  ✂️  Final clips: {len(clips)}")

    rendered_clips = []
    clip_dir = os.path.join(OUTPUT_DIR, "clips")
    if os.path.exists(clip_dir):
        rendered_clips = [f for f in os.listdir(clip_dir) if f.endswith('.mp4')]
    print(f"  🎥 Rendered clips: {len(rendered_clips)}")

    if rendered_clips:
        print(f"\n  📂 Output files in {clip_dir}:")
        for f in sorted(os.listdir(clip_dir)):
            fp = os.path.join(clip_dir, f)
            size = os.path.getsize(fp) / 1024
            unit = "KB"
            if size > 1024:
                size /= 1024
                unit = "MB"
            print(f"    • {f} ({size:.1f} {unit})")

    print(f"\n{'='*70}")
    print("  ✅ All tests completed!")
    print(f"{'='*70}\n")


if __name__ == "__main__":
    main()
