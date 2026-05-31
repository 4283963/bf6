import asyncio
from typing import Dict, List, Callable, Optional
from datetime import datetime
import json


class TaskQueue:
    def __init__(self):
        self.queue: Optional[asyncio.Queue] = None
        self.active_tasks: Dict[int, dict] = {}
        self.status_callbacks: List[Callable] = []
        self.broadcast_timeout = 5.0

    def init_queue(self):
        if self.queue is None:
            self.queue = asyncio.Queue()

    def add_status_callback(self, callback: Callable):
        self.status_callbacks.append(callback)

    def remove_status_callback(self, callback: Callable):
        if callback in self.status_callbacks:
            self.status_callbacks.remove(callback)

    async def broadcast_status(self, status_data: dict):
        dead_callbacks = []
        for callback in self.status_callbacks:
            try:
                await asyncio.wait_for(callback(status_data), timeout=self.broadcast_timeout)
            except asyncio.TimeoutError:
                dead_callbacks.append(callback)
            except Exception as e:
                print(f"Error in status callback: {e}")
                dead_callbacks.append(callback)
        for cb in dead_callbacks:
            if cb in self.status_callbacks:
                self.status_callbacks.remove(cb)

    def enqueue_task(self, task_data: dict):
        task_id = task_data["task_id"]
        self.active_tasks[task_id] = {
            "task_id": task_id,
            "article_id": task_data["article_id"],
            "account_id": task_data["account_id"],
            "platform_name": task_data["platform_name"],
            "status": "queued",
            "status_message": "排队中",
            "article_url": None,
            "error_message": None,
            "created_at": datetime.utcnow().isoformat(),
        }
        asyncio.ensure_future(self._enqueue_and_broadcast(task_data, task_id))

    async def _enqueue_and_broadcast(self, task_data: dict, task_id: int):
        try:
            await self.broadcast_status(self.active_tasks[task_id])
        except Exception:
            pass
        await self.queue.put(task_data)

    async def update_task_status(self, task_id: int, status: str, status_message: str,
                                 article_url: str = None, error_message: str = None):
        if task_id in self.active_tasks:
            self.active_tasks[task_id].update({
                "status": status,
                "status_message": status_message,
                "article_url": article_url,
                "error_message": error_message,
                "updated_at": datetime.utcnow().isoformat(),
            })
            try:
                await asyncio.wait_for(
                    self.broadcast_status(self.active_tasks[task_id]),
                    timeout=self.broadcast_timeout
                )
            except asyncio.TimeoutError:
                pass
            except Exception:
                pass

    def get_task_status(self, task_id: int):
        return self.active_tasks.get(task_id)

    def get_all_tasks(self):
        return list(self.active_tasks.values())


task_queue = TaskQueue()
