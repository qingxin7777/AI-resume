import json
import logging

from sqlalchemy.orm import Session

from app.models.job import Job, JobAnalysis
from app.services.openai_client import chat_completion
from app.prompts.jd_analysis import SYSTEM, USER_TEMPLATE, RESPONSE_SCHEMA

logger = logging.getLogger(__name__)


def analyze_jd(db: Session, job_id: str):
    """对 JD 进行 AI 分析（同步执行，由 BackgroundTasks 调用）"""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        return

    try:
        job.status = "processing"
        db.commit()

        messages = [
            {"role": "system", "content": SYSTEM},
            {
                "role": "user",
                "content": USER_TEMPLATE.format(jd_text=job.raw_text),
            },
        ]

        result = chat_completion(messages, response_format=RESPONSE_SCHEMA)

        # 如果 AI 解析出了 title 和 company，更新 Job 记录
        if result.get("title") and not job.title:
            job.title = result["title"]
        if result.get("company") and not job.company:
            job.company = result["company"]

        # 保存分析结果
        existing = (
            db.query(JobAnalysis).filter(JobAnalysis.job_id == job_id).first()
        )
        if existing:
            existing.role_profile = result.get("role_profile")
            existing.core_abilities = result.get("core_abilities", [])
            existing.required_skills = result.get("required_skills", [])
            existing.preferred_skills = result.get("preferred_skills", [])
            existing.keywords = result.get("keywords", [])
            existing.raw_ai_response = json.dumps(result, ensure_ascii=False)
        else:
            analysis = JobAnalysis(
                job_id=job_id,
                role_profile=result.get("role_profile"),
                core_abilities=result.get("core_abilities", []),
                required_skills=result.get("required_skills", []),
                preferred_skills=result.get("preferred_skills", []),
                keywords=result.get("keywords", []),
                raw_ai_response=json.dumps(result, ensure_ascii=False),
            )
            db.add(analysis)

        job.status = "ready"
        db.commit()

    except Exception as e:
        logger.error(f"JD 分析失败 job_id={job_id}: {e}")
        job.status = "error"
        db.commit()
