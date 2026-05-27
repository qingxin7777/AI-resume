import uuid
from datetime import datetime

from sqlalchemy import String, Text, JSON, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def gen_uuid() -> str:
    return str(uuid.uuid4())


class Experience(Base):
    __tablename__ = "experiences"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    category: Mapped[str] = mapped_column(
        String(20), nullable=False
    )  # education, project, internship, campus_activity, skill_cert
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    organization: Mapped[str | None] = mapped_column(String(200))
    role: Mapped[str | None] = mapped_column(String(200))
    start_date: Mapped[str | None] = mapped_column(String(20))
    end_date: Mapped[str | None] = mapped_column(String(20))
    description: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), default="pending"
    )  # pending, processing, ready, error
    created_at: Mapped[str] = mapped_column(
        String(30), default=lambda: datetime.now().isoformat()
    )
    updated_at: Mapped[str] = mapped_column(
        String(30), default=lambda: datetime.now().isoformat()
    )

    tags: Mapped[list["ExperienceTag"]] = relationship(
        back_populates="experience", cascade="all, delete-orphan"
    )
    ai_analysis: Mapped["ExperienceAIAnalysis | None"] = relationship(
        back_populates="experience", cascade="all, delete-orphan", uselist=False
    )


class Tag(Base):
    __tablename__ = "tags"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    dimension: Mapped[str] = mapped_column(
        String(20), nullable=False
    )  # skill, industry, tech, role, soft_skill

    experiences: Mapped[list["ExperienceTag"]] = relationship(
        back_populates="tag", cascade="all, delete-orphan"
    )


class ExperienceTag(Base):
    __tablename__ = "experience_tags"
    __table_args__ = (
        UniqueConstraint("experience_id", "tag_id", name="uq_experience_tag"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    experience_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("experiences.id", ondelete="CASCADE"), nullable=False
    )
    tag_id: Mapped[int] = mapped_column(
        ForeignKey("tags.id", ondelete="CASCADE"), nullable=False
    )

    experience: Mapped["Experience"] = relationship(back_populates="tags")
    tag: Mapped["Tag"] = relationship(back_populates="experiences")


class ExperienceAIAnalysis(Base):
    __tablename__ = "experience_ai_analysis"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    experience_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("experiences.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )
    ability_analysis: Mapped[str | None] = mapped_column(Text)
    keywords: Mapped[str | None] = mapped_column(JSON)
    raw_ai_response: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[str] = mapped_column(
        String(30), default=lambda: datetime.now().isoformat()
    )

    experience: Mapped["Experience"] = relationship(back_populates="ai_analysis")
