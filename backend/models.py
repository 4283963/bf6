from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime


class PlatformAccount(Base):
    __tablename__ = "platform_accounts"

    id = Column(Integer, primary_key=True, index=True)
    platform_name = Column(String(100), nullable=False)
    platform_type = Column(String(50), nullable=False)
    username = Column(String(200), nullable=False)
    password = Column(String(500), nullable=False)
    cookie = Column(Text, nullable=True)
    is_active = Column(Integer, default=1)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    publish_tasks = relationship("PublishTask", back_populates="account")


class Article(Base):
    __tablename__ = "articles"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    content = Column(Text, nullable=False)
    cover_image = Column(String(500), nullable=True)
    images = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    publish_tasks = relationship("PublishTask", back_populates="article")


class PublishTask(Base):
    __tablename__ = "publish_tasks"

    id = Column(Integer, primary_key=True, index=True)
    article_id = Column(Integer, ForeignKey("articles.id"))
    account_id = Column(Integer, ForeignKey("platform_accounts.id"))
    status = Column(String(50), default="pending")
    status_message = Column(String(500), nullable=True)
    article_url = Column(String(500), nullable=True)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    article = relationship("Article", back_populates="publish_tasks")
    account = relationship("PlatformAccount", back_populates="publish_tasks")
