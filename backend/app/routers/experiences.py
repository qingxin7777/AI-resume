from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.experience import Experience, Tag, ExperienceTag, ExperienceAIAnalysis
from app.schemas.experience import (
    ExperienceCreate,
    ExperienceUpdate,
    ExperienceResponse,
    ExperienceListResponse,
    TagResponse,
    AIAnalysisResponse,
)
from app.schemas import APIResponse
from app.services.tagging_service import tag_experience

router = APIRouter(prefix="/experiences", tags=["经历管理"])


@router.post("", response_model=APIResponse)
def create_experience(
    data: ExperienceCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    experience = Experience(
        category=data.category,
        title=data.title,
        organization=data.organization,
        role=data.role,
        start_date=data.start_date,
        end_date=data.end_date,
        description=data.description,
    )
    db.add(experience)
    db.commit()
    db.refresh(experience)

    background_tasks.add_task(tag_experience, db=db, experience_id=experience.id)

    return APIResponse(
        data={"id": experience.id, "status": "pending"},
        message="经历已创建，AI 正在分析标签...",
    )


@router.get("", response_model=ExperienceListResponse)
def list_experiences(
    category: str | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Experience)
    if category:
        query = query.filter(Experience.category == category)
    if search:
        query = query.filter(Experience.title.contains(search) | Experience.description.contains(search))
    query = query.order_by(Experience.created_at.desc())
    items = query.all()
    return ExperienceListResponse(
        items=[_to_response(db, e) for e in items],
        total=len(items),
    )


@router.get("/{experience_id}", response_model=ExperienceResponse)
def get_experience(experience_id: str, db: Session = Depends(get_db)):
    exp = db.query(Experience).filter(Experience.id == experience_id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="经历不存在")
    return _to_response(db, exp)


@router.put("/{experience_id}", response_model=APIResponse)
def update_experience(
    experience_id: str,
    data: ExperienceUpdate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    exp = db.query(Experience).filter(Experience.id == experience_id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="经历不存在")

    update_data = data.model_dump(exclude_unset=True)
    desc_changed = "description" in update_data
    for key, value in update_data.items():
        setattr(exp, key, value)
    db.commit()
    db.refresh(exp)

    if desc_changed:
        background_tasks.add_task(tag_experience, db=db, experience_id=exp.id)
        return APIResponse(message="经历已更新，AI 正在重新分析标签...")

    return APIResponse(data={"id": exp.id}, message="经历已更新")


@router.delete("/{experience_id}", response_model=APIResponse)
def delete_experience(experience_id: str, db: Session = Depends(get_db)):
    exp = db.query(Experience).filter(Experience.id == experience_id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="经历不存在")
    db.delete(exp)
    db.commit()
    return APIResponse(message="经历已删除")


@router.post("/{experience_id}/retag", response_model=APIResponse)
def retag_experience(
    experience_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    exp = db.query(Experience).filter(Experience.id == experience_id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="经历不存在")
    background_tasks.add_task(tag_experience, db=db, experience_id=experience_id)
    return APIResponse(message="AI 正在重新分析标签...")


def _to_response(db: Session, exp: Experience) -> ExperienceResponse:
    tags = []
    for et in exp.tags:
        if et.tag:
            tags.append(TagResponse(id=et.tag.id, name=et.tag.name, dimension=et.tag.dimension))

    analysis = None
    if exp.ai_analysis:
        analysis = AIAnalysisResponse(
            ability_analysis=exp.ai_analysis.ability_analysis,
            keywords=exp.ai_analysis.keywords,
        )

    return ExperienceResponse(
        id=exp.id,
        category=exp.category,
        title=exp.title,
        organization=exp.organization,
        role=exp.role,
        start_date=exp.start_date,
        end_date=exp.end_date,
        description=exp.description,
        status=exp.status,
        tags=tags,
        ai_analysis=analysis,
        created_at=exp.created_at,
        updated_at=exp.updated_at,
    )
