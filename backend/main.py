from fastapi import FastAPI, Depends, HTTPException, WebSocket, WebSocketDisconnect, UploadFile, File, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from contextlib import asynccontextmanager
from sqlalchemy.orm import Session
from typing import List, AsyncGenerator
import json
import os
import shutil
from datetime import datetime
from pathlib import Path

from database import engine, get_db, Base
from models import PlatformAccount, Article, PublishTask
from schemas import (
    PlatformAccountCreate, PlatformAccountResponse,
    ArticleResponse, PublishTaskResponse,
    PublishRequest, StatusUpdate
)
from task_queue import task_queue
from publisher import start_workers, PLATFORM_CONFIGS
from content_processor import process_for_platform

Base.metadata.create_all(bind=engine)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    task_queue.init_queue()
    db = next(get_db())
    if db.query(PlatformAccount).count() == 0:
        default_accounts = [
            PlatformAccount(
                platform_name="微信公众号",
                platform_type="wechat",
                username="admin@example.com",
                password="password123",
                is_active=1,
            ),
            PlatformAccount(
                platform_name="新浪微博",
                platform_type="weibo",
                username="user123",
                password="pass456",
                is_active=1,
            ),
            PlatformAccount(
                platform_name="知乎专栏",
                platform_type="zhihu",
                username="zhihu_user",
                password="zhihu_pass",
                is_active=1,
            ),
            PlatformAccount(
                platform_name="B站专栏",
                platform_type="bilibili",
                username="bili_user",
                password="bili_pass",
                is_active=1,
            ),
            PlatformAccount(
                platform_name="今日头条",
                platform_type="toutiao",
                username="toutiao_user",
                password="toutiao_pass",
                is_active=1,
            ),
            PlatformAccount(
                platform_name="小红书",
                platform_type="xiaohongshu",
                username="xhs_user",
                password="xhs_pass",
                is_active=1,
            ),
            PlatformAccount(
                platform_name="抖音",
                platform_type="douyin",
                username="douyin_user",
                password="douyin_pass",
                is_active=1,
            ),
            PlatformAccount(
                platform_name="快手",
                platform_type="kuaishou",
                username="ks_user",
                password="ks_pass",
                is_active=1,
            ),
        ]
        db.add_all(default_accounts)
        db.commit()
    db.close()
    start_workers(num_workers=3)
    yield


app = FastAPI(title="自媒体多账号群发系统", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

FRONTEND_DIST = Path(__file__).parent.parent / "frontend" / "dist"
os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")


@app.get("/api/accounts", response_model=List[PlatformAccountResponse])
def get_accounts(db: Session = Depends(get_db)):
    accounts = db.query(PlatformAccount).filter(PlatformAccount.is_active == 1).all()
    return accounts


@app.post("/api/accounts", response_model=PlatformAccountResponse)
def create_account(account: PlatformAccountCreate, db: Session = Depends(get_db)):
    db_account = PlatformAccount(**account.dict())
    db.add(db_account)
    db.commit()
    db.refresh(db_account)
    return db_account


@app.get("/api/platforms")
def get_platforms():
    platforms = []
    for key, config in PLATFORM_CONFIGS.items():
        platforms.append({
            "type": key,
            "name": config["name"],
        })
    return platforms


@app.post("/api/upload")
async def upload_image(file: UploadFile = File(...)):
    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    filename = f"{timestamp}_{file.filename}"
    file_path = f"uploads/{filename}"

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return {"url": f"/uploads/{filename}", "filename": filename}


@app.post("/api/publish")
async def publish_article(request: PublishRequest, db: Session = Depends(get_db)):
    article = Article(
        title=request.title,
        content=request.content,
        cover_image=request.cover_image,
        images=json.dumps(request.images) if request.images else None,
    )
    db.add(article)
    db.flush()

    article_data = {
        "title": request.title,
        "content": request.content,
        "cover_image": request.cover_image,
        "images": request.images or [],
        "tags": request.tags or [],
    }

    tasks = []
    for account_id in request.account_ids:
        account = db.query(PlatformAccount).filter(
            PlatformAccount.id == account_id,
            PlatformAccount.is_active == 1
        ).first()
        if not account:
            continue

        platform_config = PLATFORM_CONFIGS.get(account.platform_type, {})
        preprocess_result = process_for_platform(
            platform_config=platform_config,
            title=request.title,
            content=request.content,
            existing_tags=request.tags,
        )

        task = PublishTask(
            article_id=article.id,
            account_id=account.id,
            status="pending",
            status_message="等待处理",
        )
        db.add(task)
        db.flush()

        task_data = {
            "task_id": task.id,
            "article_id": article.id,
            "account_id": account.id,
            "platform_type": account.platform_type,
            "platform_name": account.platform_name,
            "account": {
                "id": account.id,
                "username": account.username,
                "password": account.password,
                "cookie": account.cookie,
            },
            "article": article_data,
            "preprocess_result": preprocess_result,
        }

        task_queue.enqueue_task(task_data)

        initial_status = {
            "task_id": task.id,
            "article_id": article.id,
            "account_id": account.id,
            "platform_name": account.platform_name,
            "platform_type": account.platform_type,
            "status": "queued",
            "status_message": "排队中",
            "article_url": None,
            "error_message": None,
            "created_at": datetime.utcnow().isoformat(),
            "preprocess": preprocess_result,
        }
        task_queue.active_tasks[task.id] = initial_status

        tasks.append({
            "task": task,
            "platform_type": account.platform_type,
            "platform_name": account.platform_name,
            "preprocess": preprocess_result,
        })

    db.commit()

    return {
        "article_id": article.id,
        "tasks": [
            {
                "task_id": t["task"].id,
                "platform_name": t["platform_name"],
                "platform_type": t["platform_type"],
                "preprocess": t["preprocess"],
            }
            for t in tasks
        ],
    }


@app.get("/api/tasks", response_model=List[PublishTaskResponse])
def get_tasks(article_id: int = None, db: Session = Depends(get_db)):
    query = db.query(PublishTask).join(PlatformAccount)
    if article_id:
        query = query.filter(PublishTask.article_id == article_id)
    tasks = query.order_by(PublishTask.created_at.desc()).all()
    return tasks


@app.get("/api/tasks/{task_id}", response_model=PublishTaskResponse)
def get_task(task_id: int, db: Session = Depends(get_db)):
    task = db.query(PublishTask).filter(PublishTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except:
                pass


manager = ConnectionManager()


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)

    async def status_callback(status_data: dict):
        await websocket.send_json(status_data)

    task_queue.add_status_callback(status_callback)

    try:
        initial_data = {
            "type": "initial",
            "tasks": task_queue.get_all_tasks(),
        }
        await websocket.send_json(initial_data)

        while True:
            data = await websocket.receive_text()
            try:
                message = json.loads(data)
                if message.get("type") == "ping":
                    await websocket.send_json({"type": "pong"})
            except:
                pass
    except WebSocketDisconnect:
        task_queue.remove_status_callback(status_callback)
        manager.disconnect(websocket)
    except Exception as e:
        print(f"WebSocket error: {e}")
        task_queue.remove_status_callback(status_callback)
        manager.disconnect(websocket)


@app.get("/")
async def read_root():
    if FRONTEND_DIST.exists():
        return FileResponse(str(FRONTEND_DIST / "index.html"))
    return {"message": "自媒体多账号群发系统 API 服务运行中"}


@app.get("/{path:path}")
async def spa_fallback(path: str, request: Request):
    if path.startswith("api/") or path.startswith("uploads/") or path.startswith("ws"):
        raise HTTPException(status_code=404, detail="Not Found")
    if FRONTEND_DIST.exists():
        index_path = FRONTEND_DIST / "index.html"
        if index_path.exists():
            return FileResponse(str(index_path))
    return {"message": "自媒体多账号群发系统 API 服务运行中"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
