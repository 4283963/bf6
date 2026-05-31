export interface PlatformAccount {
  id: number;
  platform_name: string;
  platform_type: string;
  username: string;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface PlatformType {
  type: string;
  name: string;
}

export type TaskStatus = 'queued' | 'logging_in' | 'logged_in' | 'uploading' | 'uploaded' | 'publishing' | 'success' | 'failed';

export interface ContentPreprocess {
  original_content: string;
  processed_content: string;
  original_word_count: number;
  final_word_count: number;
  needs_padded: boolean;
  added_summary: string;
  auto_keywords: string[];
  auto_categories: string[];
  auto_tags: string[];
}

export interface StatusUpdate {
  task_id: number;
  article_id?: number;
  account_id?: number;
  platform_name: string;
  platform_type?: string;
  status: TaskStatus;
  status_message: string;
  article_url?: string;
  error_message?: string;
  created_at?: string;
  updated_at?: string;
  preprocess?: ContentPreprocess;
}

export interface PublishRequest {
  title: string;
  content: string;
  cover_image?: string;
  images?: string[];
  tags?: string[];
  account_ids: number[];
}

export interface PublishResponse {
  article_id: number;
  tasks: Array<{
    task_id: number;
    platform_name: string;
    platform_type: string;
    preprocess?: ContentPreprocess;
  }>;
}

export interface UploadResponse {
  url: string;
  filename: string;
}

export interface PublishTask {
  id: number;
  article_id: number;
  account_id: number;
  status: TaskStatus;
  status_message?: string;
  article_url?: string;
  error_message?: string;
  created_at: string;
  updated_at: string;
  account?: PlatformAccount;
}

export const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string; bgColor: string }> = {
  queued: { label: '排队中', color: 'text-gray-500', bgColor: 'bg-gray-100' },
  logging_in: { label: '登录中', color: 'text-blue-600', bgColor: 'bg-blue-50' },
  logged_in: { label: '登录成功', color: 'text-blue-600', bgColor: 'bg-blue-50' },
  uploading: { label: '上传中', color: 'text-orange-600', bgColor: 'bg-orange-50' },
  uploaded: { label: '上传完成', color: 'text-orange-600', bgColor: 'bg-orange-50' },
  publishing: { label: '发布中', color: 'text-purple-600', bgColor: 'bg-purple-50' },
  success: { label: '成功', color: 'text-green-600', bgColor: 'bg-green-50' },
  failed: { label: '失败', color: 'text-red-600', bgColor: 'bg-red-50' },
};

export const PLATFORM_ICONS: Record<string, string> = {
  wechat: '💬',
  weibo: '📢',
  zhihu: '💡',
  bilibili: '📺',
  toutiao: '📰',
  xiaohongshu: '📕',
  douyin: '🎵',
  kuaishou: '🎬',
};
