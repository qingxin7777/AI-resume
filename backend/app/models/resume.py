from datetime import datetime

from sqlalchemy import String, Text, JSON, Integer, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base
from app.models.experience import gen_uuid


class Resume(Base):
    __tablename__ = "resumes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    job_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False
    )
    title: Mapped[str | None] = mapped_column(String(200))
    content_markdown: Mapped[str | None] = mapped_column(Text)
    content_json: Mapped[str | None] = mapped_column(JSON)
    format: Mapped[str] = mapped_column(String(20), default="markdown")
    created_at: Mapped[str] = mapped_column(
        String(30), default=lambda: datetime.now().isoformat()
    )
    updated_at: Mapped[str] = mapped_column(
        String(30), default=lambda: datetime.now().isoformat()
    )


class ResumeExperience(Base):
    __tablename__ = "resume_experiences"
    __table_args__ = (
        UniqueConstraint("resume_id", "experience_id", name="uq_resume_experience"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    resume_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False
    )
    experience_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("experiences.id", ondelete="CASCADE"),
        nullable=False,
    )
    original_text: Mapped[str] = mapped_column(Text, nullable=False)
    rewritten_text: Mapped[str | None] = mapped_column(Text)
    section_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_selected: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
