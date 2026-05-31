import { useEffect, useState } from 'react';
import { Send, RotateCcw, Wifi, WifiOff, Rocket } from 'lucide-react';
import { useStore } from '@/store';
import { api } from '@/services/api';
import { wsService } from '@/services/websocket';
import EditorPanel from '@/components/EditorPanel';
import PlatformSelector from '@/components/PlatformSelector';
import StatusTracker from '@/components/StatusTracker';
import { cn } from '@/lib/utils';

export default function Home() {
  const {
    title,
    content,
    coverImage,
    images,
    tags,
    selectedAccountIds,
    isPublishing,
    publishError,
    setAccounts,
    updateTask,
    setTasks,
    setIsPublishing,
    setCurrentArticleId,
    setPublishError,
    resetForm,
  } = useStore();

  const [wsConnected, setWsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getAccounts()
      .then((accounts) => setAccounts(accounts))
      .catch((err) => {
        console.error('加载账号失败:', err);
        setError('无法加载平台账号，请确保后端服务已启动');
      });

    wsService.onInitial((tasks) => {
      setWsConnected(true);
      setTasks(tasks);
    });

    const unsubMessage = wsService.onMessage((task) => {
      updateTask(task);
    });

    wsService.connect();

    const checkInterval = setInterval(() => {
      setWsConnected(wsService.isConnected());
    }, 1000);

    return () => {
      clearInterval(checkInterval);
      unsubMessage();
      wsService.disconnect();
    };
  }, []);

  const canPublish = title.trim() && content.trim() && selectedAccountIds.length > 0 && !isPublishing;

  const handlePublish = async () => {
    if (!canPublish) return;

    setError(null);
    setPublishError(null);
    setIsPublishing(true);

    try {
      const response = await api.publish({
        title: title.trim(),
        content: content.trim(),
        cover_image: coverImage || undefined,
        images: images.length > 0 ? images : undefined,
        tags: tags.length > 0 ? tags : undefined,
        account_ids: selectedAccountIds,
      });

      setCurrentArticleId(response.article_id);

      response.tasks.forEach((task) => {
        updateTask({
          task_id: task.task_id,
          platform_name: task.platform_name,
          platform_type: task.platform_type,
          status: 'queued',
          status_message: '排队中',
          preprocess: task.preprocess,
        });
      });

      setIsPublishing(false);
    } catch (err: any) {
      console.error('发布失败:', err);
      const errMsg = err.message || '发布请求失败，请检查网络连接';
      setError(errMsg);
      setPublishError(errMsg);
      setIsPublishing(false);
    }
  };

  const handleReset = () => {
    if (isPublishing) {
      if (!confirm('发布正在进行中，确定要重置吗？')) {
        return;
      }
    }
    resetForm();
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
                <Rocket className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  自媒体群发系统
                </h1>
                <p className="text-xs text-gray-500">多平台一键发布，实时状态追踪</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div
                className={cn(
                  'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium',
                  wsConnected
                    ? 'bg-green-50 text-green-600'
                    : 'bg-red-50 text-red-600'
                )}
              >
                {wsConnected ? (
                  <>
                    <Wifi className="w-3.5 h-3.5" />
                    实时连接
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5" />
                    连接断开
                  </>
                )}
              </div>

              <button
                onClick={handleReset}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium',
                  'transition-all duration-200',
                  'bg-gray-100 text-gray-700 hover:bg-gray-200',
                  isPublishing && 'opacity-50'
                )}
              >
                <RotateCcw className="w-4 h-4" />
                重置
              </button>

              <button
                onClick={handlePublish}
                disabled={!canPublish}
                className={cn(
                  'flex items-center gap-2 px-6 py-2 rounded-lg text-sm font-semibold text-white',
                  'transition-all duration-200 shadow-lg',
                  canPublish
                    ? 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 hover:shadow-xl hover:shadow-blue-500/30 hover:-translate-y-0.5 active:translate-y-0'
                    : 'bg-gray-300 cursor-not-allowed shadow-none'
                )}
              >
                {isPublishing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    发布中...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    一键发布 ({selectedAccountIds.length})
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {(error || publishError) && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
            {error || publishError}
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
          <div className="lg:col-span-3 h-[calc(100vh-180px)]">
            <EditorPanel />
          </div>
          <div className="lg:col-span-2 h-[calc(100vh-180px)]">
            <PlatformSelector />
          </div>
        </div>

        <StatusTracker />
      </main>
    </div>
  );
}
