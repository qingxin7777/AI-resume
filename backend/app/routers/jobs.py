from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, UploadFile
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.job import Job, JobAnalysis
from app.schemas.job import (
    JobCreate,
    JobUpdate,
    JobResponse,
    JobListResponse,
    JobAnalysisResponse,
    JobUploadResponse,
)
from app.schemas import APIResponse
from app.services.jd_analysis_service import analyze_jd

router = APIRouter(prefix="/jobs", tags=["JD 管理"])


def _job_to_response(job: Job) -> JobResponse:
    analysis = None
    if job.analysis:
        analysis = JobAnalysisResponse(
            role_profile=job.analysis.role_profile,
            core_abilities=job.analysis.core_abilities,
            required_skills=job.analysis.required_skills,
            preferred_skills=job.analysis.preferred_skills,
            keywords=job.analysis.keywords,
        )
    return JobResponse(
        id=job.id,
        title=job.title,
        company=job.company,
        raw_text=job.raw_text,
        source_type=job.source_type,
        status=job.status,
        analysis=analysis,
        created_at=job.created_at,
        updated_at=job.updated_at,
    )


@router.post("", response_model=APIResponse)
def create_job(
    data: JobCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    job = Job(
        title=data.title,
        company=data.company,
        raw_text=data.raw_text,
        source_type=data.source_type,
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    background_tasks.add_task(analyze_jd, db=db, job_id=job.id)

    return APIResponse(
        data={"id": job.id, "status": "pending"},
        message="JD 已创建，AI 正在分析...",
    )


@router.get("", response_model=JobListResponse)
def list_jobs(db: Session = Depends(get_db)):
    items = db.query(Job).order_by(Job.created_at.desc()).all()
    return JobListResponse(
        items=[_job_to_response(j) for j in items],
        total=len(items),
    )


@router.get("/{job_id}", response_model=JobResponse)
def get_job(job_id: str, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="JD 不存在")
    return _job_to_response(job)


@router.put("/{job_id}", response_model=APIResponse)
def update_job(
    job_id: str,
    data: JobUpdate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="JD 不存在")

    update_data = data.model_dump(exclude_unset=True)
    text_changed = "raw_text" in update_data
    for key, value in update_data.items():
        setattr(job, key, value)
    db.commit()
    db.refresh(job)

    if text_changed:
        background_tasks.add_task(analyze_jd, db=db, job_id=job.id)
        return APIResponse(message="JD 已更新，AI 正在重新分析...")

    return APIResponse(data={"id": job.id}, message="JD 已更新")


@router.delete("/{job_id}", response_model=APIResponse)
def delete_job(job_id: str, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="JD 不存在")
    db.delete(job)
    db.commit()
    return APIResponse(message="JD 已删除")


@router.post("/{job_id}/reanalyze", response_model=APIResponse)
def reanalyze_job(
    job_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="JD 不存在")
    background_tasks.add_task(analyze_jd, db=db, job_id=job_id)
    return APIResponse(message="AI 正在重新分析 JD...")


@router.post("/upload", response_model=JobUploadResponse)
async def upload_jd_file(file: UploadFile):
    """上传 JD 文件（PDF/图片），返回提取的文本"""
    content = await file.read()

    if file.filename and file.filename.lower().endswith(".pdf"):
        try:
            from io import BytesIO
            from PyPDF2 import PdfReader

            reader = PdfReader(BytesIO(content))
            text = "\n".join(
                page.extract_text() for page in reader.pages if page.extract_text()
            )
        except Exception:
            raise HTTPException(status_code=400, detail="PDF 文件解析失败")
    else:
        # 纯文本文件
        text = content.decode("utf-8", errors="ignore")

    return JobUploadResponse(raw_text=text.strip())
