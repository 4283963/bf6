from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class PlatformAccountBase(BaseModel):
    platform_name: str
    platform_type: str
    username: str
    password: str
    cookie: Optional[str] = None
    is_active: int = 1


class PlatformAccountCreate(PlatformAccountBase):
    pass


class PlatformAccountResponse(PlatformAccountBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ArticleBase(BaseModel):
    title: str
    content: str
    cover_image: Optional[str] = None
    images: Optional[str] = None


class ArticleCreate(ArticleBase):
    pass


class ArticleResponse(ArticleBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class PublishTaskBase(BaseModel):
    article_id: int
    account_id: int
    status: str = "pending"
    status_message: Optional[str] = None
    article_url: Optional[str] = None
    error_message: Optional[str] = None


class PublishTaskResponse(PublishTaskBase):
    id: int
    created_at: datetime
    updated_at: datetime
    account: Optional[PlatformAccountResponse] = None

    class Config:
        from_attributes = True


class PublishRequest(BaseModel):
    title: str
    content: str
    cover_image: Optional[str] = None
    images: Optional[List[str]] = None
    tags: Optional[List[str]] = None
    account_ids: List[int]


class StatusUpdate(BaseModel):
    task_id: int
    platform_name: str
    platform_type: Optional[str] = None
    status: str
    status_message: str
    article_url: Optional[str] = None
    error_message: Optional[str] = None
    preprocess: Optional[dict] = None
