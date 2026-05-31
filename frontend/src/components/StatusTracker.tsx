import { useState, useMemo } from 'react';
import { Activity, CheckCircle, XCircle, Clock, Copy, ExternalLink, ChevronDown, ChevronUp, AlertCircle, Upload, LogIn, Send } from 'lucide-react';
import { useStore } from '@/store';
import { STATUS_CONFIG, PLATFORM_ICONS, TaskStatus, StatusUpdate } from '@/types';
import { cn } from '@/lib/utils';

const STATUS_ICONS: Record<TaskStatus, React.ReactNode> = {
  queued: <Clock className="w-4 h-4" />,
  logging_in: <LogIn className="w-4 h-4 animate-pulse" />,
  logged_in: <CheckCircle className="w-4 h-4" />,
  uploading: <Upload className="w-4 h-4 animate-pulse" />,
  uploaded: <CheckCircle className="w-4 h-4" />,
  publishing: <Send className="w-4 h-4 animate-pulse" />,
  success: <CheckCircle className="w-4 h-4" />,
  failed: <XCircle className="w-4 h-4" />,
};

const STATUS_ORDER: TaskStatus[] = ['queued', 'logging_in', 'uploading', 'publishing', 'success'];

function getStatusProgress(status: TaskStatus): number {
  const index = STATUS_ORDER.findIndex((s) => s === status);
  if (status === 'failed') return 100;
  if (index === -1) return 0;
  return Math.round((index / (STATUS_ORDER.length - 1)) * 100);
}

function TaskCard({ task }: { task: StatusUpdate }) {
  const [expanded, setExpanded] = useState(false);
  const [showPreprocess, setShowPreprocess] = useState(false);
  const [copied, setCopied] = useState(false);

  const statusConfig = STATUS_CONFIG[task.status] || STATUS_CONFIG.queued;
  const progress = getStatusProgress(task.status);
  const icon = PLATFORM_ICONS[task.platform_name] || '📱';
  const isFinished = task.status === 'success' || task.status === 'failed';
  const isInProgress = !isFinished && task.status !== 'queued';
  const preprocess = task.preprocess;

  const copyLink = async () => {
    if (task.article_url) {
      await navigator.clipboard.writeText(task.article_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border-2 transition-all duration-300',
        isFinished
          ? task.status === 'success'
            ? 'border-green-200 bg-green-50/50'
            : 'border-red-200 bg-red-50/50'
          : isInProgress
          ? 'border-blue-200 bg-blue-50/50'
          : 'border-gray-200 bg-white'
      )}
    >
      {isInProgress && (
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer" />
      )}

      <div className="relative p-4">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              'w-10 h-10 rounded-lg flex items-center justify-center text-xl shrink-0',
              statusConfig.bgColor
            )}
          >
            {icon}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-semibold text-gray-800 truncate">
                {task.platform_name}
              </h4>
              <span
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium shrink-0',
                  statusConfig.bgColor,
                  statusConfig.color
                )}
              >
                {STATUS_ICONS[task.status]}
                {statusConfig.label}
              </span>
            </div>

            <p className="mt-1 text-sm text-gray-600 truncate">
              {task.status_message}
            </p>

            <div className="mt-3">
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-500 ease-out',
                    task.status === 'failed'
                      ? 'bg-red-500'
                      : task.status === 'success'
                      ? 'bg-green-500'
                      : 'bg-gradient-to-r from-blue-500 to-indigo-500'
                  )}
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex justify-between mt-1 text-xs text-gray-500">
                <span>{progress}%</span>
                {task.updated_at && (
                  <span>{new Date(task.updated_at).toLocaleTimeString()}</span>
                )}
              </div>
            </div>

            {task.article_url && (
              <div className="mt-3 flex items-center gap-2 p-2 bg-white rounded-lg border border-gray-200">
                <ExternalLink className="w-4 h-4 text-gray-400 shrink-0" />
                <a
                  href={task.article_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 text-sm text-blue-600 hover:text-blue-700 hover:underline truncate"
                >
                  {task.article_url}
                </a>
                <button
                  onClick={copyLink}
                  className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                  title="复制链接"
                >
                  {copied ? (
                    <CheckCircle className="w-4 h-4 text-green-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            )}

            {task.error_message && (
              <div>
                <button
                  onClick={() => setExpanded(!expanded)}
                  className="mt-2 flex items-center gap-1 text-xs text-red-600 hover:text-red-700"
                >
                  <AlertCircle className="w-3.5 h-3.5" />
                  查看错误详情
                  {expanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
                {expanded && (
                  <div className="mt-2 p-3 bg-red-100 rounded-lg text-sm text-red-700">
                    {task.error_message}
                  </div>
                )}
              </div>
            )}

            {preprocess && (
              <div className="mt-3">
                <button
                  onClick={() => setShowPreprocess(!showPreprocess)}
                  className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700"
                >
                  <Activity className="w-3.5 h-3.5" />
                  {preprocess.needs_padded ? '已自动补全内容' : '内容处理详情'}
                  {showPreprocess ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
                {showPreprocess && (
                  <div className="mt-2 p-3 bg-indigo-50 rounded-lg border border-indigo-100">
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">原文字数</span>
                        <span className="font-medium text-gray-700">{preprocess.original_word_count} 字</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">处理后字数</span>
                        <span className={cn(
                          'font-medium',
                          preprocess.needs_padded ? 'text-green-600' : 'text-gray-700'
                        )}>
                          {preprocess.final_word_count} 字
                          {preprocess.needs_padded && ' ✓'}
                        </span>
                      </div>
                      {preprocess.auto_tags.length > 0 && (
                        <div>
                          <span className="text-gray-500 block mb-1">自动标签</span>
                          <div className="flex flex-wrap gap-1">
                            {preprocess.auto_tags.slice(0, 5).map((tag, i) => (
                              <span
                                key={i}
                                className="inline-block px-2 py-0.5 bg-white text-indigo-600 rounded text-xs border border-indigo-200"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {preprocess.added_summary && (
                        <div>
                          <span className="text-gray-500 block mb-1">自动补全内容</span>
                          <div className="p-2 bg-white rounded border border-gray-200 text-gray-600 text-xs leading-relaxed max-h-24 overflow-y-auto">
                            {preprocess.added_summary}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StatusTracker() {
  const tasksObj = useStore((state) => state.tasks);
  const isPublishing = useStore((state) => state.isPublishing);

  const tasks = useMemo(() => {
    const statusOrder: Record<TaskStatus, number> = {
      queued: 0,
      logging_in: 1,
      logged_in: 2,
      uploading: 3,
      uploaded: 4,
      publishing: 5,
      success: 6,
      failed: 6,
    };
    return Object.values(tasksObj).sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);
  }, [tasksObj]);

  const successCount = useMemo(() => tasks.filter((t) => t.status === 'success').length, [tasks]);
  const failedCount = useMemo(() => tasks.filter((t) => t.status === 'failed').length, [tasks]);
  const inProgressCount = useMemo(() => tasks.filter(
    (t) => !['success', 'failed', 'queued'].includes(t.status)
  ).length, [tasks]);
  const queuedCount = useMemo(() => tasks.filter((t) => t.status === 'queued').length, [tasks]);

  if (tasks.length === 0 && !isPublishing) {
    return null;
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-emerald-50 to-teal-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-gray-800">发布状态</h2>
          </div>
          <div className="flex items-center gap-3">
            {queuedCount > 0 && (
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <Clock className="w-3.5 h-3.5" />
                排队 {queuedCount}
              </span>
            )}
            {inProgressCount > 0 && (
              <span className="flex items-center gap-1 text-xs text-blue-600">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                进行中 {inProgressCount}
              </span>
            )}
            {successCount > 0 && (
              <span className="flex items-center gap-1 text-xs text-green-600">
                <CheckCircle className="w-3.5 h-3.5" />
                成功 {successCount}
              </span>
            )}
            {failedCount > 0 && (
              <span className="flex items-center gap-1 text-xs text-red-600">
                <XCircle className="w-3.5 h-3.5" />
                失败 {failedCount}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 max-h-[400px] overflow-y-auto">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {tasks.map((task) => (
            <TaskCard key={task.task_id} task={task} />
          ))}
        </div>
      </div>
    </div>
  );
}
