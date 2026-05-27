from pydantic import BaseModel


class MatchResultResponse(BaseModel):
    id: int
    job_id: str
    experience_id: str
    vector_similarity_score: float
    tag_overlap_score: float
    combined_score: float
    relevance_rank: int

    model_config = {"from_attributes": True}


class MatchResultWithExp(MatchResultResponse):
    experience_title: str = ""
    experience_category: str = ""
    experience_description: str = ""
    tags: list[str] = []


class MatchResultsList(BaseModel):
    job_id: str
    items: list[MatchResultWithExp]
    total: int
