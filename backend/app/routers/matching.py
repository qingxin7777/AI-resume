from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.matching import MatchResultsList, MatchResultWithExp
from app.schemas import APIResponse
from app.services.matching_service import run_matching

router = APIRouter(prefix="/jobs", tags=["匹配引擎"])


@router.post("/{job_id}/match", response_model=APIResponse)
def trigger_matching(job_id: str, db: Session = Depends(get_db)):
    try:
        results = run_matching(db, job_id)
        return APIResponse(
            data={"job_id": job_id, "items": results, "total": len(results)},
            message=f"匹配完成，共找到 {len(results)} 条相关经历",
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{job_id}/matches", response_model=MatchResultsList)
def get_match_results(
    job_id: str,
    min_score: float = Query(0.0, ge=0.0, le=1.0),
    db: Session = Depends(get_db),
):
    from app.models.match import MatchResult
    from app.models.experience import Experience, ExperienceTag

    matches = (
        db.query(MatchResult)
        .filter(MatchResult.job_id == job_id)
        .order_by(MatchResult.combined_score.desc())
        .all()
    )

    if not matches:
        raise HTTPException(status_code=404, detail="未找到匹配结果，请先执行匹配")

    items = []
    for m in matches:
        if m.combined_score < min_score:
            continue
        exp = db.query(Experience).filter(Experience.id == m.experience_id).first()
        tag_names = []
        if exp:
            for et in exp.tags:
                if et.tag:
                    tag_names.append(et.tag.name)

        items.append(
            MatchResultWithExp(
                id=m.id,
                job_id=m.job_id,
                experience_id=m.experience_id,
                vector_similarity_score=m.vector_similarity_score,
                tag_overlap_score=m.tag_overlap_score,
                combined_score=m.combined_score,
                relevance_rank=m.relevance_rank,
                experience_title=exp.title if exp else "",
                experience_category=exp.category if exp else "",
                experience_description=exp.description[:200] if exp else "",
                tags=tag_names,
            )
        )

    return MatchResultsList(job_id=job_id, items=items, total=len(items))
