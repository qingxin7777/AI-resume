from datetime import datetime
from pydantic import BaseModel, Field


class TagResponse(BaseModel):
    id: int
    name: str
    dimension: str

    model_config = {"from_attributes": True}


class AIAnalysisResponse(BaseModel):
    ability_analysis: str | None = None
    keywords: list[str] | None = None

    model_config = {"from_attributes": True}


class ExperienceCreate(BaseModel):
    category: str = Field(..., description="education/project/internship/campus_activity/skill_cert")
    title: str = Field(..., max_length=200)
    organization: str | None = None
    role: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    description: str


class ExperienceUpdate(BaseModel):
    category: str | None = None
    title: str | None = None
    organization: str | None = None
    role: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    description: str | None = None


class ExperienceResponse(BaseModel):
    id: str
    category: str
    title: str
    organization: str | None = None
    role: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    description: str
    status: str
    tags: list[TagResponse] = []
    ai_analysis: AIAnalysisResponse | None = None
    created_at: str
    updated_at: str

    model_config = {"from_attributes": True}


class ExperienceListResponse(BaseModel):
    items: list[ExperienceResponse]
    total: int
