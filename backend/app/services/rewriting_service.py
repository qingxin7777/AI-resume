import asyncio
import logging

from sqlalchemy.orm import Session

from app.models.experience import Experience
from app.models.job import Job, JobAnalysis
from app.services.openai_client import chat_completion
from app.prompts.rewriting import SYSTEM, USER_TEMPLATE, RESPONSE_SCHEMA

logger = logging.getLogger(__name__)


async def rewrite_experience(
    db: Session, experience_id: str, job_id: str
) -> dict:
    """重写单条经历"""
    experience = db.query(Experience).filter(Experience.id == experience_id).first()
    job = db.query(Job).filter(Job.id == job_id).first()
    job_analysis = db.query(JobAnalysis).filter(JobAnalysis.job_id == job_id).first()

    if not experience or not job or not job_analysis:
        raise ValueError("经历或 JD 不存在")

    core_abilities = job_analysis.core_abilities or []
    keywords = job_analysis.keywords or []
    role_profile = job_analysis.role_profile or {}

    messages = [
        {"role": "system", "content": SYSTEM},
        {
            "role": "user",
            "content": USER_TEMPLATE.format(
                job_title=job.title or role_profile.get("title", ""),
                job_summary=role_profile.get("summary", ""),
                core_abilities=", ".join(core_abilities),
                keywords=", ".join(keywords),
                category=experience.category,
                title=experience.title,
                description=experience.description,
            ),
        },
    ]

    # 在线程池中执行同步的 AI 调用
    loop = asyncio.get_event_loop()
    result = await loop.run_in_executor(
        None, lambda: chat_completion(messages, response_format=RESPONSE_SCHEMA)
    )

    return {
        "experience_id": experience_id,
        "original_text": experience.description,
        "rewritten_text": result.get("rewritten_text", ""),
        "star_format": result.get("star_format", {}),
        "emphasized_skills": result.get("emphasized_skills", []),
        "changes_summary": result.get("changes_summary", ""),
    }


async def rewrite_multiple(
    db_factory, experience_ids: list[str], job_id: str
) -> list[dict]:
    """并行重写多条经历"""
    tasks = []
    for exp_id in experience_ids:
        db = db_factory()
        try:
            tasks.append(rewrite_experience(db, exp_id, job_id))
        finally:
            pass  # db 会在任务完成后由各自任务关闭

    return await asyncio.gather(*tasks, return_exceptions=True)
