import asyncio
import random
from typing import Dict, Optional
from task_queue import task_queue
from database import SessionLocal
from models import PublishTask
from content_processor import process_for_platform


PLATFORM_CONFIGS = {
    "wechat": {
        "name": "微信公众号",
        "base_url": "https://mp.weixin.qq.com",
        "publish_delay": (3, 6),
        "success_rate": 0.95,
        "min_words": 300,
        "min_categories": 1,
        "max_categories": 3,
        "needs_summary": True,
        "tag_prefix": "#",
    },
    "weibo": {
        "name": "新浪微博",
        "base_url": "https://weibo.com",
        "publish_delay": (2, 5),
        "success_rate": 0.92,
        "min_words": 0,
        "min_categories": 0,
        "max_categories": 5,
        "needs_summary": False,
        "tag_prefix": "#",
    },
    "zhihu": {
        "name": "知乎",
        "base_url": "https://zhuanlan.zhihu.com",
        "publish_delay": (4, 7),
        "success_rate": 0.90,
        "min_words": 500,
        "min_categories": 3,
        "max_categories": 5,
        "needs_summary": True,
        "tag_prefix": "",
    },
    "bilibili": {
        "name": "B站",
        "base_url": "https://www.bilibili.com",
        "publish_delay": (3, 6),
        "success_rate": 0.88,
        "min_words": 200,
        "min_categories": 2,
        "max_categories": 4,
        "needs_summary": True,
        "tag_prefix": "#",
    },
    "toutiao": {
        "name": "今日头条",
        "base_url": "https://www.toutiao.com",
        "publish_delay": (2, 4),
        "success_rate": 0.93,
        "min_words": 500,
        "min_categories": 3,
        "max_categories": 5,
        "needs_summary": True,
        "tag_prefix": "#",
    },
    "xiaohongshu": {
        "name": "小红书",
        "base_url": "https://www.xiaohongshu.com",
        "publish_delay": (3, 5),
        "success_rate": 0.85,
        "min_words": 300,
        "min_categories": 3,
        "max_categories": 5,
        "needs_summary": True,
        "tag_prefix": "#",
    },
    "douyin": {
        "name": "抖音",
        "base_url": "https://www.douyin.com",
        "publish_delay": (2, 5),
        "success_rate": 0.91,
        "min_words": 100,
        "min_categories": 2,
        "max_categories": 5,
        "needs_summary": False,
        "tag_prefix": "#",
    },
    "kuaishou": {
        "name": "快手",
        "base_url": "https://www.kuaishou.com",
        "publish_delay": (3, 6),
        "success_rate": 0.89,
        "min_words": 100,
        "min_categories": 2,
        "max_categories": 5,
        "needs_summary": False,
        "tag_prefix": "#",
    },
}

TASK_TIMEOUT = 120
LOGIN_TIMEOUT = 30
UPLOAD_TIMEOUT = 60
PUBLISH_TIMEOUT = 60


class PlatformPublisher:
    def __init__(self, platform_type: str, account: Dict, article: Dict, preprocess_result: Optional[Dict] = None):
        self.platform_type = platform_type
        self.account = account
        self.original_article = article
        self.config = PLATFORM_CONFIGS.get(platform_type, {
            "name": platform_type,
            "base_url": f"https://{platform_type}.com",
            "publish_delay": (2, 5),
            "success_rate": 0.9,
        })
        self.preprocess_result = preprocess_result
        if self.preprocess_result:
            self.article = {
                **article,
                "content": self.preprocess_result["processed_content"],
                "tags": self.preprocess_result["auto_tags"],
                "categories": self.preprocess_result["auto_categories"],
            }
        else:
            self.article = article

    def get_preprocess_info(self) -> Dict:
        return self.preprocess_result or {}

    async def simulate_login(self, task_id: int) -> bool:
        await task_queue.update_task_status(
            task_id, "logging_in", "正在登录..."
        )
        await asyncio.sleep(random.uniform(1, 3))

        if random.random() < 0.95:
            await task_queue.update_task_status(
                task_id, "logged_in", "登录成功"
            )
            return True
        else:
            error_msg = "账号或密码错误，或需要验证码"
            await task_queue.update_task_status(
                task_id, "failed", "登录失败",
                error_message=error_msg
            )
            self._update_db_task(task_id, "failed", error_message=error_msg)
            return False

    async def simulate_upload_images(self, task_id: int) -> bool:
        images = self.article.get("images", [])
        if not images:
            return True

        await task_queue.update_task_status(
            task_id, "uploading", f"正在上传图片 (0/{len(images)})"
        )

        for i, img in enumerate(images, 1):
            await asyncio.sleep(random.uniform(0.5, 1.5))
            await task_queue.update_task_status(
                task_id, "uploading", f"正在上传图片 ({i}/{len(images)})"
            )

            if random.random() < 0.98:
                continue
            else:
                error_msg = f"第{i}张图片上传失败，网络错误"
                await task_queue.update_task_status(
                    task_id, "failed", "图片上传失败",
                    error_message=error_msg
                )
                self._update_db_task(task_id, "failed", error_message=error_msg)
                return False

        await task_queue.update_task_status(
            task_id, "uploaded", "图片上传完成"
        )
        return True

    async def simulate_publish(self, task_id: int) -> bool:
        await task_queue.update_task_status(
            task_id, "publishing", "正在发布文章..."
        )

        delay = random.uniform(*self.config["publish_delay"])
        await asyncio.sleep(delay)

        if random.random() < self.config["success_rate"]:
            article_id = random.randint(100000, 999999)
            article_url = f"{self.config['base_url']}/article/{article_id}"

            await task_queue.update_task_status(
                task_id, "success", "发布成功",
                article_url=article_url
            )

            self._update_db_task(task_id, "success", article_url=article_url)
            return True
        else:
            error_msg = random.choice([
                "内容审核未通过",
                "发布频率限制，请稍后再试",
                "系统维护中，请稍后重试",
                "网络超时，请检查网络连接",
            ])
            await task_queue.update_task_status(
                task_id, "failed", "发布失败",
                error_message=error_msg
            )
            self._update_db_task(task_id, "failed", error_message=error_msg)
            return False

    def _update_db_task(self, task_id: int, status: str, article_url: str = None,
                        error_message: str = None):
        db = SessionLocal()
        try:
            task = db.query(PublishTask).filter(PublishTask.id == task_id).first()
            if task:
                task.status = status
                task.article_url = article_url
                task.error_message = error_message
                db.commit()
        except Exception as e:
            print(f"Error updating DB task: {e}")
        finally:
            db.close()

    async def publish(self, task_id: int) -> bool:
        if not await self.simulate_login(task_id):
            return False

        if not await self.simulate_upload_images(task_id):
            return False

        return await self.simulate_publish(task_id)


async def publish_worker():
    while True:
        if task_queue.queue is None:
            await asyncio.sleep(0.1)
            continue
        task_data = await task_queue.queue.get()
        task_id = task_data["task_id"]
        try:
            preprocess_result = task_data.get("preprocess_result")
            if not preprocess_result:
                preprocess_result = process_for_platform(
                    platform_config=PLATFORM_CONFIGS.get(task_data["platform_type"], {}),
                    title=task_data["article"].get("title", ""),
                    content=task_data["article"].get("content", ""),
                    existing_tags=task_data["article"].get("tags"),
                )

            await task_queue.update_task_status(
                task_id, "queued", "排队中",
                article_url=None,
                error_message=None,
            )
            current_status = task_queue.get_task_status(task_id) or {}
            if isinstance(current_status, dict):
                current_status["preprocess"] = preprocess_result
                task_queue.active_tasks[task_id] = current_status

            publisher = PlatformPublisher(
                platform_type=task_data["platform_type"],
                account=task_data["account"],
                article=task_data["article"],
                preprocess_result=preprocess_result,
            )
            try:
                await asyncio.wait_for(
                    publisher.publish(task_id),
                    timeout=TASK_TIMEOUT
                )
            except asyncio.TimeoutError:
                error_msg = f"任务超时（超过{TASK_TIMEOUT}秒），已自动取消"
                await task_queue.update_task_status(
                    task_id, "failed", "任务超时",
                    error_message=error_msg
                )
                db = SessionLocal()
                try:
                    task = db.query(PublishTask).filter(
                        PublishTask.id == task_id
                    ).first()
                    if task:
                        task.status = "failed"
                        task.error_message = error_msg
                        db.commit()
                except Exception as db_e:
                    print(f"DB error: {db_e}")
                finally:
                    db.close()
        except Exception as e:
            try:
                await task_queue.update_task_status(
                    task_id, "failed", "系统错误",
                    error_message=str(e)
                )
            except Exception:
                pass
            db = SessionLocal()
            try:
                task = db.query(PublishTask).filter(
                    PublishTask.id == task_id
                ).first()
                if task:
                    task.status = "failed"
                    task.error_message = str(e)
                    db.commit()
            except Exception as db_e:
                print(f"DB error: {db_e}")
            finally:
                db.close()
        finally:
            task_queue.queue.task_done()


def start_workers(num_workers: int = 3):
    for i in range(num_workers):
        asyncio.create_task(publish_worker())
