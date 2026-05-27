from pydantic import BaseModel, Field


class JobCreate(BaseModel):
    title: str | None = None
    company: str | None = None
    raw_text: str
    source_type: str = "text"


class JobUpdate(BaseModel):
    title: str | None = None
    company: str | None = None
    raw_text: str | None = None


class JobAnalysisResponse(BaseModel):
    role_profile: dict | None = None
    core_abilities: list[str] | None = None
    required_skills: list[dict] | None = None
    preferred_skills: list[dict] | None = None
    keywords: list[str] | None = None

    model_config = {"from_attributes": True}


class JobResponse(BaseModel):
    id: str
    title: str | None = None
    company: str | None = None
    raw_text: str
    source_type: str
    status: str
    analysis: JobAnalysisResponse | None = None
    created_at: str
    updated_at: str

    model_config = {"from_attributes": True}


class JobListResponse(BaseModel):
    items: list[JobResponse]
    total: int


class JobUploadResponse(BaseModel):
    raw_text: str
