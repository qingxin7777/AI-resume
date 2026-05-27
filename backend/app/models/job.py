from datetime import datetime

from sqlalchemy import String, Text, JSON, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.experience import gen_uuid


class Job(Base):
    __tablename__ = "jobs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    title: Mapped[str | None] = mapped_column(String(200))
    company: Mapped[str | None] = mapped_column(String(200))
    raw_text: Mapped[str] = mapped_column(Text, nullable=False)
    source_type: Mapped[str] = mapped_column(
        String(20), default="text"
    )  # text, pdf, image_ocr
    status: Mapped[str] = mapped_column(
        String(20), default="pending"
    )  # pending, processing, ready, error
    created_at: Mapped[str] = mapped_column(
        String(30), default=lambda: datetime.now().isoformat()
    )
    updated_at: Mapped[str] = mapped_column(
        String(30), default=lambda: datetime.now().isoformat()
    )

    analysis: Mapped["JobAnalysis | None"] = relationship(
        back_populates="job", cascade="all, delete-orphan", uselist=False
    )


class JobAnalysis(Base):
    __tablename__ = "job_analysis"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    job_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("jobs.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )
    role_profile: Mapped[str | None] = mapped_column(JSON)
    core_abilities: Mapped[str | None] = mapped_column(JSON)
    required_skills: Mapped[str | None] = mapped_column(JSON)
    preferred_skills: Mapped[str | None] = mapped_column(JSON)
    keywords: Mapped[str | None] = mapped_column(JSON)
    raw_ai_response: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[str] = mapped_column(
        String(30), default=lambda: datetime.now().isoformat()
    )

    job: Mapped["Job"] = relationship(back_populates="analysis")
