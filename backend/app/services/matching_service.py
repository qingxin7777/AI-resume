import logging

from sqlalchemy.orm import Session

from app.config import settings
from app.models.experience import Experience, ExperienceTag, ExperienceAIAnalysis
from app.models.job import Job, JobAnalysis
from app.models.match import MatchResult
from app.vector_store.numpy_store import vector_store

logger = logging.getLogger(__name__)


def run_matching(db: Session, job_id: str) -> list[dict]:
    """执行 JD 与经历的匹配，返回排序后的匹配结果"""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise ValueError(f"JD 不存在: {job_id}")

    job_analysis = db.query(JobAnalysis).filter(JobAnalysis.job_id == job_id).first()
    if not job_analysis:
        raise ValueError(f"JD 尚未完成分析，请稍后再试")

    # 收集 JD 关键词
    jd_keywords = set()
    if job_analysis.keywords:
        jd_keywords.update(job_analysis.keywords)
    if job_analysis.required_skills:
        for skill in job_analysis.required_skills:
            jd_keywords.add(skill.get("name", ""))
    if job_analysis.preferred_skills:
        for skill in job_analysis.preferred_skills:
            jd_keywords.add(skill.get("name", ""))

    # 向量检索：确保经历已存入向量库
    experiences = db.query(Experience).filter(Experience.status == "ready").all()
    _ensure_experiences_in_store(db, experiences)

    # 查询向量相似度 top 20
    vector_results = vector_store.query(job.raw_text, n_results=20)

    # 删除旧的匹配结果
    db.query(MatchResult).filter(MatchResult.job_id == job_id).delete()

    results = []
    for rank, (exp_id, vec_score, _meta) in enumerate(vector_results):
        experience = db.query(Experience).filter(Experience.id == exp_id).first()
        if not experience:
            continue

        # 计算标签重合度
        tag_overlap = _compute_tag_overlap(db, exp_id, jd_keywords)

        # 综合得分
        combined = (
            settings.match_vector_weight * vec_score
            + settings.match_tag_weight * tag_overlap
        )

        match = MatchResult(
            job_id=job_id,
            experience_id=exp_id,
            vector_similarity_score=round(vec_score, 4),
            tag_overlap_score=round(tag_overlap, 4),
            combined_score=round(combined, 4),
            relevance_rank=rank + 1,
        )
        db.add(match)
        db.flush()  # 立即获取 match.id

        # 收集经历标签名
        exp_tag_names = []
        for et in experience.tags:
            if et.tag:
                exp_tag_names.append(et.tag.name)

        results.append(
            {
                "id": match.id,
                "experience_id": exp_id,
                "experience_title": experience.title,
                "experience_category": experience.category,
                "experience_description": experience.description[:200],
                "vector_similarity_score": round(vec_score, 4),
                "tag_overlap_score": round(tag_overlap, 4),
                "combined_score": round(combined, 4),
                "relevance_rank": rank + 1,
                "tags": exp_tag_names,
            }
        )

    db.commit()

    # 按综合得分重新排序
    results.sort(key=lambda x: x["combined_score"], reverse=True)
    for i, r in enumerate(results):
        r["relevance_rank"] = i + 1

    return results


def _ensure_experiences_in_store(db: Session, experiences: list[Experience]):
    """确保经历已存入向量库（检查已有条目避免重复嵌入）"""
    for exp in experiences:
        # 拼接完整文本用于嵌入
        text = f"{exp.title}\n{exp.description}"
        analysis = (
            db.query(ExperienceAIAnalysis)
            .filter(ExperienceAIAnalysis.experience_id == exp.id)
            .first()
        )
        if analysis and analysis.keywords:
            text += "\n" + " ".join(analysis.keywords)

        # 收集标签
        exp_tags = (
            db.query(ExperienceTag).filter(ExperienceTag.experience_id == exp.id).all()
        )
        tag_names = []
        for et in exp_tags:
            tag = et.tag
            if tag:
                tag_names.append(tag.name)

        vector_store.add(
            doc_id=exp.id,
            text=text,
            metadata={
                "category": exp.category,
                "title": exp.title,
                "tag_names": tag_names,
            },
        )


def _compute_tag_overlap(
    db: Session, experience_id: str, jd_keywords: set[str]
) -> float:
    """计算经历标签与 JD 关键词的 Jaccard 相似度"""
    # 收集经历的所有标签和关键词
    exp_tags = (
        db.query(ExperienceTag).filter(ExperienceTag.experience_id == experience_id).all()
    )
    exp_keywords = set()
    for et in exp_tags:
        if et.tag:
            exp_keywords.add(et.tag.name.lower())

    analysis = (
        db.query(ExperienceAIAnalysis)
        .filter(ExperienceAIAnalysis.experience_id == experience_id)
        .first()
    )
    if analysis and analysis.keywords:
        for kw in analysis.keywords:
            exp_keywords.add(kw.lower())

    jd_set = {k.lower() for k in jd_keywords}

    if not jd_set or not exp_keywords:
        return 0.0

    intersection = jd_set & exp_keywords
    union = jd_set | exp_keywords

    return len(intersection) / len(union) if union else 0.0
