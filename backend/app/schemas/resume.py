from pydantic import BaseModel


class ResumeGenerateRequest(BaseModel):
    job_id: str
    experience_ids: list[str]
    format: str = "markdown"  # markdown, json, text
    title: str | None = None


class ResumeExperienceResponse(BaseModel):
    id: int
    experience_id: str
    original_text: str
    rewritten_text: str | None = None
    section_order: int
    is_selected: int

    model_config = {"from_attributes": True}


class ResumeResponse(BaseModel):
    id: str
    job_id: str
    title: str | None = None
    format: str
    content_markdown: str | None = None
    content_json: dict | None = None
    created_at: str
    updated_at: str

    model_config = {"from_attributes": True}


class ResumeDetailResponse(ResumeResponse):
    experiences: list[ResumeExperienceResponse] = []


class ResumeListResponse(BaseModel):
    items: list[ResumeResponse]
    total: int
