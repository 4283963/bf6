import { useRef, useState } from 'react';
import { Upload, X, Image as ImageIcon, FileText, Type, Hash, BarChart3 } from 'lucide-react';
import { useStore } from '@/store';
import { api } from '@/services/api';
import { cn } from '@/lib/utils';

function countChineseWords(text: string): number {
  const chineseChars = text.match(/[\u4e00-\u9fff]/g);
  return chineseChars ? chineseChars.length : 0;
}

export default function EditorPanel() {
  const {
    title,
    content,
    coverImage,
    images,
    tags,
    isPublishing,
    setTitle,
    setContent,
    setCoverImage,
    addImage,
    removeImage,
    addTag,
    removeTag,
  } = useStore();

  const [uploading, setUploading] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState('');
  const coverInputRef = useRef<HTMLInputElement>(null);
  const imagesInputRef = useRef<HTMLInputElement>(null);

  const wordCount = countChineseWords(content);

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (tagInput.trim()) {
        addTag(tagInput);
        setTagInput('');
      }
    }
  };

  const handleImageUpload = async (
    file: File,
    type: 'cover' | 'content'
  ) => {
    if (!file.type.startsWith('image/')) {
      alert('请选择图片文件');
      return;
    }

    setUploading(type);
    try {
      const response = await api.uploadImage(file);
      const isDev = import.meta.env.DEV;
      const imageUrl = isDev ? `http://localhost:8000${response.url}` : response.url;

      if (type === 'cover') {
        setCoverImage(imageUrl);
      } else {
        addImage(imageUrl);
      }
    } catch (error) {
      console.error('上传失败:', error);
      alert('图片上传失败，请重试');
    } finally {
      setUploading(null);
    }
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageUpload(file, 'cover');
    }
    if (e.target) e.target.value = '';
  };

  const handleImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file) => {
        handleImageUpload(file, 'content');
      });
    }
    if (e.target) e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent, type: 'cover' | 'content') => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      handleImageUpload(file, type);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  return (
    <div className="h-full flex flex-col bg-white rounded-2xl shadow-lg overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-bold text-gray-800">文章编辑</h2>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <Type className="w-4 h-4" />
            文章标题
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="请输入文章标题..."
            disabled={isPublishing}
            className={cn(
              'w-full px-4 py-3 text-lg font-medium border-2 rounded-xl',
              'transition-all duration-200 outline-none',
              'border-gray-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100',
              'placeholder:text-gray-400',
              isPublishing && 'bg-gray-50 cursor-not-allowed'
            )}
          />
        </div>

        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <ImageIcon className="w-4 h-4" />
            封面图片
          </label>
          <div
            onClick={() => !isPublishing && coverInputRef.current?.click()}
            onDrop={(e) => handleDrop(e, 'cover')}
            onDragOver={handleDragOver}
            className={cn(
              'relative border-2 border-dashed rounded-xl p-4',
              'transition-all duration-200 cursor-pointer',
              'border-gray-200 hover:border-blue-400 hover:bg-blue-50/50',
              isPublishing && 'cursor-not-allowed opacity-60'
            )}
          >
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              onChange={handleCoverChange}
              disabled={isPublishing}
              className="hidden"
            />
            {coverImage ? (
              <div className="relative group">
                <img
                  src={coverImage}
                  alt="封面"
                  className="w-full h-48 object-cover rounded-lg"
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isPublishing) setCoverImage(null);
                  }}
                  className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-32 text-gray-400">
                {uploading === 'cover' ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    <span>上传中...</span>
                  </div>
                ) : (
                  <>
                    <Upload className="w-8 h-8 mb-2" />
                    <span className="text-sm">点击或拖拽上传封面图片</span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="flex items-center justify-between mb-2">
            <span className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <FileText className="w-4 h-4" />
              文章内容
            </span>
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <BarChart3 className="w-3.5 h-3.5" />
              {wordCount} 字
            </span>
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="请输入文章内容..."
            disabled={isPublishing}
            rows={10}
            className={cn(
              'w-full px-4 py-3 border-2 rounded-xl resize-none',
              'transition-all duration-200 outline-none',
              'border-gray-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100',
              'placeholder:text-gray-400 font-sans leading-relaxed',
              isPublishing && 'bg-gray-50 cursor-not-allowed'
            )}
          />
          <div className="mt-2 text-xs text-gray-400">
            💡 系统会根据各平台字数要求自动在末尾补全内容，不用担心字数不够
          </div>
        </div>

        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <Hash className="w-4 h-4" />
            标签（可选）
          </label>
          <div className="flex flex-wrap gap-2 mb-2">
            {tags.map((tag, index) => (
              <span
                key={index}
                className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm"
              >
                #{tag}
                <button
                  onClick={() => !isPublishing && removeTag(index)}
                  disabled={isPublishing}
                  className="ml-1 hover:text-blue-900 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleTagKeyDown}
            placeholder="输入标签后按回车添加，系统会自动补充平台标签"
            disabled={isPublishing}
            className={cn(
              'w-full px-4 py-2 border-2 rounded-xl text-sm',
              'transition-all duration-200 outline-none',
              'border-gray-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100',
              'placeholder:text-gray-400',
              isPublishing && 'bg-gray-50 cursor-not-allowed'
            )}
          />
        </div>

        <div>
          <label className="flex items-center justify-between mb-2">
            <span className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <ImageIcon className="w-4 h-4" />
              配图 ({images.length})
            </span>
            <button
              onClick={() => !isPublishing && imagesInputRef.current?.click()}
              disabled={isPublishing}
              className={cn(
                'px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg',
                'hover:bg-blue-100 transition-colors',
                isPublishing && 'opacity-50 cursor-not-allowed'
              )}
            >
              + 添加图片
            </button>
          </label>
          <input
            ref={imagesInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleImagesChange}
            disabled={isPublishing}
            className="hidden"
          />
          {images.length > 0 ? (
            <div className="grid grid-cols-3 gap-3">
              {images.map((img, index) => (
                <div
                  key={index}
                  className="relative group aspect-square rounded-lg overflow-hidden bg-gray-100"
                >
                  <img
                    src={img}
                    alt={`配图 ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={() => !isPublishing && removeImage(img)}
                    disabled={isPublishing}
                    className="absolute top-1.5 right-1.5 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div
              onDrop={(e) => handleDrop(e, 'content')}
              onDragOver={handleDragOver}
              onClick={() => !isPublishing && imagesInputRef.current?.click()}
              className={cn(
                'border-2 border-dashed rounded-xl p-8 text-center',
                'transition-all duration-200 cursor-pointer',
                'border-gray-200 hover:border-blue-400 hover:bg-blue-50/50',
                isPublishing && 'cursor-not-allowed opacity-60'
              )}
            >
              {uploading === 'content' ? (
                <div className="flex items-center justify-center gap-2 text-gray-400">
                  <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  <span>上传中...</span>
                </div>
              ) : (
                <div className="text-gray-400">
                  <Upload className="w-8 h-8 mx-auto mb-2" />
                  <span className="text-sm">点击或拖拽上传配图（支持多选）</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
