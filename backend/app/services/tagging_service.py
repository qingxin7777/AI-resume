import json
import logging

from sqlalchemy.orm import Session

from app.models.experience import Experience, Tag, ExperienceTag, ExperienceAIAnalysis
from app.services.openai_client import chat_completion
from app.prompts.tagging import SYSTEM, USER_TEMPLATE, RESPONSE_SCHEMA

logger = logging.getLogger(__name__)


def tag_experience(db: Session, experience_id: str):
    """对经历进行 AI 标签化（同步执行，由 BackgroundTasks 调用）"""
    experience = db.query(Experience).filter(Experience.id == experience_id).first()
    if not experience:
        return

    try:
        experience.status = "processing"
        db.commit()

        messages = [
            {"role": "system", "content": SYSTEM},
            {
                "role": "user",
                "content": USER_TEMPLATE.format(
                    category=experience.category,
                    title=experience.title,
                    description=experience.description,
                ),
            },
        ]

        result = chat_completion(messages, response_format=RESPONSE_SCHEMA)

        # 处理标签
        for tag_data in result.get("tags", []):
            tag_name = tag_data["name"]
            dimension = tag_data["dimension"]

            # 查找或创建标签
            tag = db.query(Tag).filter(Tag.name == tag_name).first()
            if not tag:
                tag = Tag(name=tag_name, dimension=dimension)
                db.add(tag)
                db.flush()

            # 创建关联（避免重复）
            existing = (
                db.query(ExperienceTag)
                .filter(
                    ExperienceTag.experience_id == experience_id,
                    ExperienceTag.tag_id == tag.id,
                )
                .first()
            )
            if not existing:
                db.add(ExperienceTag(experience_id=experience_id, tag_id=tag.id))

        # 保存 AI 分析结果
        existing_analysis = (
            db.query(ExperienceAIAnalysis)
            .filter(ExperienceAIAnalysis.experience_id == experience_id)
            .first()
        )
        if existing_analysis:
            existing_analysis.ability_analysis = result.get("ability_analysis", "")
            existing_analysis.keywords = result.get("keywords", [])
            existing_analysis.raw_ai_response = json.dumps(result, ensure_ascii=False)
        else:
            analysis = ExperienceAIAnalysis(
                experience_id=experience_id,
                ability_analysis=result.get("ability_analysis", ""),
                keywords=result.get("keywords", []),
                raw_ai_response=json.dumps(result, ensure_ascii=False),
            )
            db.add(analysis)

        experience.status = "ready"
        db.commit()

    except Exception as e:
        logger.error(f"标签化失败 experience_id={experience_id}: {e}")
        experience.status = "error"
        db.commit()
