import json

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session

from app.database import get_db, SessionLocal
from app.models.experience import Experience
from app.models.job import Job, JobAnalysis
from app.models.resume import Resume, ResumeExperience
from app.schemas.resume import (
    ResumeGenerateRequest,
    ResumeResponse,
    ResumeDetailResponse,
    ResumeListResponse,
    ResumeExperienceResponse,
)
from app.schemas import APIResponse
from app.services.rewriting_service import rewrite_multiple

router = APIRouter(prefix="/resumes", tags=["简历生成"])


def _make_db():
    db = SessionLocal()
    try:
        return db
    finally:
        pass


@router.post("/generate", response_model=APIResponse)
async def generate_resume(data: ResumeGenerateRequest):
    db = SessionLocal()
    try:
        job = db.query(Job).filter(Job.id == data.job_id).first()
        if not job:
            raise HTTPException(status_code=404, detail="JD 不存在")

        # 创建简历记录
        resume = Resume(
            job_id=data.job_id,
            title=data.title or f"{job.title or '未命名'} - 定制简历",
            format=data.format,
        )
        db.add(resume)
        db.commit()
        db.refresh(resume)

        # 添加原始经历到简历中
        for i, exp_id in enumerate(data.experience_ids):
            exp = db.query(Experience).filter(Experience.id == exp_id).first()
            if not exp:
                continue
            re = ResumeExperience(
                resume_id=resume.id,
                experience_id=exp_id,
                original_text=exp.description,
                section_order=i,
            )
            db.add(re)
        db.commit()

        # 并行 AI 改写（每个任务需要独立的 db session）
        async def rewrite_with_own_db(exp_id: str):
            own_db = SessionLocal()
            try:
                from app.services.rewriting_service import rewrite_experience
                return await rewrite_experience(own_db, exp_id, data.job_id)
            finally:
                own_db.close()

        tasks = [rewrite_with_own_db(eid) for eid in data.experience_ids]
        results = await __import__("asyncio").gather(*tasks, return_exceptions=True)

        # 保存改写结果
        job_analysis = db.query(JobAnalysis).filter(JobAnalysis.job_id == data.job_id).first()

        for result in results:
            if isinstance(result, Exception):
                continue
            exp_id = result["experience_id"]
            resume_exp = (
                db.query(ResumeExperience)
                .filter(
                    ResumeExperience.resume_id == resume.id,
                    ResumeExperience.experience_id == exp_id,
                )
                .first()
            )
            if resume_exp:
                resume_exp.rewritten_text = result["rewritten_text"]
        db.commit()

        # 组装简历内容
        resume_exps = (
            db.query(ResumeExperience)
            .filter(ResumeExperience.resume_id == resume.id)
            .order_by(ResumeExperience.section_order)
            .all()
        )

        markdown = _assemble_markdown(job, job_analysis, resume_exps, db)
        resume.content_markdown = markdown
        resume.content_json = _assemble_json(job, job_analysis, resume_exps, db)
        db.commit()

        return APIResponse(
            data={"id": resume.id, "content_markdown": markdown},
            message="简历生成完成",
        )
    finally:
        db.close()


@router.get("", response_model=ResumeListResponse)
def list_resumes(db: Session = Depends(get_db)):
    items = db.query(Resume).order_by(Resume.created_at.desc()).all()
    return ResumeListResponse(
        items=[ResumeResponse.model_validate(r) for r in items],
        total=len(items),
    )


@router.get("/{resume_id}", response_model=ResumeDetailResponse)
def get_resume(resume_id: str, db: Session = Depends(get_db)):
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="简历不存在")

    resume_exps = (
        db.query(ResumeExperience)
        .filter(ResumeExperience.resume_id == resume_id)
        .order_by(ResumeExperience.section_order)
        .all()
    )

    return ResumeDetailResponse(
        id=resume.id,
        job_id=resume.job_id,
        title=resume.title,
        format=resume.format,
        content_markdown=resume.content_markdown,
        content_json=resume.content_json,
        created_at=resume.created_at,
        updated_at=resume.updated_at,
        experiences=[
            ResumeExperienceResponse.model_validate(re) for re in resume_exps
        ],
    )


@router.get("/{resume_id}/export")
def export_resume(resume_id: str, format: str = "markdown", db: Session = Depends(get_db)):
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="简历不存在")

    if format == "markdown" and resume.content_markdown:
        return PlainTextResponse(resume.content_markdown, media_type="text/markdown")
    elif format == "json" and resume.content_json:
        return PlainTextResponse(
            json.dumps(resume.content_json, ensure_ascii=False, indent=2),
            media_type="application/json",
        )
    elif format == "text" and resume.content_markdown:
        return PlainTextResponse(resume.content_markdown, media_type="text/plain")

    raise HTTPException(status_code=400, detail="不支持的格式")


@router.delete("/{resume_id}", response_model=APIResponse)
def delete_resume(resume_id: str, db: Session = Depends(get_db)):
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="简历不存在")
    db.delete(resume)
    db.commit()
    return APIResponse(message="简历已删除")


def _assemble_markdown(job, job_analysis, resume_exps, db) -> str:
    lines = []
    lines.append(f"# {job.title or '简历'}")
    lines.append("")
    lines.append(f"## 目标岗位：{job.title or '未命名'}")
    lines.append("")

    # 技能
    if job_analysis and job_analysis.required_skills:
        lines.append("## 技能")
        skills = [s.get("name", "") for s in job_analysis.required_skills]
        lines.append("、".join(skills))
        lines.append("")

    # 经历
    for re in resume_exps:
        if not re.is_selected:
            continue
        exp = db.query(Experience).filter(Experience.id == re.experience_id).first()
        if not exp:
            continue
        lines.append(f"## {exp.title}")
        lines.append(f"*{exp.organization or ''}* | {exp.start_date or ''} - {exp.end_date or ''}")
        lines.append("")
        text = re.rewritten_text or re.original_text
        lines.append(text)
        lines.append("")

    return "\n".join(lines)


def _assemble_json(job, job_analysis, resume_exps, db) -> dict:
    sections = []
    for re in resume_exps:
        if not re.is_selected:
            continue
        exp = db.query(Experience).filter(Experience.id == re.experience_id).first()
        if not exp:
            continue
        sections.append({
            "title": exp.title,
            "organization": exp.organization,
            "date": f"{exp.start_date or ''} - {exp.end_date or ''}",
            "content": re.rewritten_text or re.original_text,
        })

    return {
        "job_title": job.title,
        "role_profile": job_analysis.role_profile if job_analysis else None,
        "sections": sections,
    }
