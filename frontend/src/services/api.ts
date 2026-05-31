import { PlatformAccount, PlatformType, PublishRequest, PublishResponse, UploadResponse, PublishTask } from '@/types';

const isDev = import.meta.env.DEV;
const API_BASE_URL = isDev ? 'http://localhost:8000' : '';

export const api = {
  async getAccounts(): Promise<PlatformAccount[]> {
    const response = await fetch(`${API_BASE_URL}/api/accounts`);
    if (!response.ok) throw new Error('获取账号列表失败');
    return response.json();
  },

  async getPlatforms(): Promise<PlatformType[]> {
    const response = await fetch(`${API_BASE_URL}/api/platforms`);
    if (!response.ok) throw new Error('获取平台列表失败');
    return response.json();
  },

  async uploadImage(file: File): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${API_BASE_URL}/api/upload`, {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) throw new Error('图片上传失败');
    return response.json();
  },

  async publish(data: PublishRequest, timeoutMs: number = 10000): Promise<PublishResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(`${API_BASE_URL}/api/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('发布失败');
      return response.json();
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error('发布请求超时，请检查网络连接');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  },

  async getTasks(articleId?: number): Promise<PublishTask[]> {
    const url = articleId
      ? `${API_BASE_URL}/api/tasks?article_id=${articleId}`
      : `${API_BASE_URL}/api/tasks`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('获取任务列表失败');
    return response.json();
  },

  async getTask(taskId: number): Promise<PublishTask> {
    const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}`);
    if (!response.ok) throw new Error('获取任务详情失败');
    return response.json();
  },
};
