import cv2
import mediapipe as mp
from scenedetect import VideoManager, SceneManager
from scenedetect.detectors import ContentDetector
import logging
import numpy as np
import warnings

# Suppress protobuf warning from mediapipe
warnings.filterwarnings("ignore", category=UserWarning, module="google.protobuf.symbol_database")

logger = logging.getLogger(__name__)

class VisualAnalysisService:
    def __init__(self):
        # Initialize MediaPipe Face Detection
        self.mp_face_detection = mp.solutions.face_detection
        self.face_detection = self.mp_face_detection.FaceDetection(
            model_selection=1, min_detection_confidence=0.5
        )

    def detect_scenes(self, video_path: str, threshold: float = 30.0):
        """
        Detect scene changes in a video.
        Returns a list of scene start/end times.
        """
        try:
            logger.info(f"Detecting scenes in {video_path}")
            video_manager = VideoManager([video_path])
            scene_manager = SceneManager()
            scene_manager.add_detector(ContentDetector(threshold=threshold))
            
            video_manager.start()
            scene_manager.detect_scenes(frame_source=video_manager)
            
            scene_list = scene_manager.get_scene_list()
            scenes = []
            for scene in scene_list:
                scenes.append({
                    "start": scene[0].get_seconds(),
                    "end": scene[1].get_seconds()
                })
            
            logger.info(f"Detected {len(scenes)} scenes")
            return scenes
        except Exception as e:
            logger.error(f"Scene detection failed: {str(e)}")
            return []

    def detect_faces(self, video_path: str, sample_rate: int = 30):
        """
        Detect faces in video frames.
        Returns a list of timestamps where faces are present.
        """
        try:
            logger.info(f"Detecting faces in {video_path}")
            cap = cv2.VideoCapture(video_path)
            fps = cap.get(cv2.CAP_PROP_FPS)
            frame_count = 0
            face_timestamps = []

            while cap.isOpened():
                success, image = cap.read()
                if not success:
                    break

                # Process every Nth frame to save time
                if frame_count % sample_rate == 0:
                    image.flags.writeable = False
                    image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
                    results = self.face_detection.process(image)

                    if results.detections:
                        # Select the largest face (most likely the speaker)
                        best_detection = None
                        best_area = 0
                        for detection in results.detections:
                            bbox = detection.location_data.relative_bounding_box
                            area = bbox.width * bbox.height
                            if area > best_area:
                                best_area = area
                                best_detection = detection

                        if best_detection:
                            bboxC = best_detection.location_data.relative_bounding_box
                            face_area = bboxC.width * bboxC.height
                            face_data = {
                                "timestamp": frame_count / fps,
                                "box": {
                                    "x": bboxC.xmin,
                                    "y": bboxC.ymin,
                                    "w": bboxC.width,
                                    "h": bboxC.height
                                },
                                "score": best_detection.score[0],
                                "area": face_area
                            }
                            face_timestamps.append(face_data)

                frame_count += 1

            cap.release()
            logger.info(f"Face detection complete. Found faces in {len(face_timestamps)} sampled frames.")
            return face_timestamps
        except Exception as e:
            logger.error(f"Face detection failed: {str(e)}")
            return []

    def analyze_video(self, video_path: str):
        """
        Combine scene detection and face detection.
        """
        scenes = self.detect_scenes(video_path)
        faces = self.detect_faces(video_path)
        
        return {
            "scenes": scenes,
            "face_timestamps": faces
        }
