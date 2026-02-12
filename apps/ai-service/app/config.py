import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "Opus AI Service"
    
    WHISPER_MODEL: str = "base"
    DEVICE: str = "cpu" # or "cuda" if available
    HF_TOKEN: str | None = None
    HF_TOKEN: str | None = None
    GEMINI_API_KEY: str | None = None
    API_URL: str = "http://localhost:4000" # Default to local NestJS backend

    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379

    # MinIO
    MINIO_ENDPOINT: str = "localhost:9000"
    MINIO_ACCESS_KEY: str = "minioadmin"
    MINIO_SECRET_KEY: str = "minioadmin"
    MINIO_USE_SSL: bool = False
    MINIO_BUCKET_VIDEOS: str = "videos"
    MINIO_BUCKET_CLIPS: str = "clips"
    MINIO_BUCKET_THUMBNAILS: str = "thumbnails"

    class Config:
        env_file = ".env"

settings = Settings()
