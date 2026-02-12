from pydantic import BaseModel

class VideoProcessRequest(BaseModel):
    video_url: str
    project_id: str

class VideoProcessResponse(BaseModel):
    job_id: str
    status: str

class JobStatusResponse(BaseModel):
    job_id: str
    status: str
    progress: int
    message: str | None = None
    error: str | None = None
