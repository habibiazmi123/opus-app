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
    API_URL: str = "http://localhost:3001" # Default to local NestJS backend

    class Config:
        env_file = ".env"

settings = Settings()
