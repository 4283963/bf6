import { create } from 'zustand';
import { PlatformAccount, StatusUpdate, TaskStatus } from '@/types';

interface AppState {
  title: string;
  content: string;
  coverImage: string | null;
  images: string[];
  tags: string[];
  selectedAccountIds: number[];
  accounts: PlatformAccount[];
  tasks: Record<number, StatusUpdate>;
  isPublishing: boolean;
  currentArticleId: number | null;
  publishError: string | null;

  setTitle: (title: string) => void;
  setContent: (content: string) => void;
  setCoverImage: (url: string | null) => void;
  addImage: (url: string) => void;
  removeImage: (url: string) => void;
  addTag: (tag: string) => void;
  removeTag: (index: number) => void;
  setAccounts: (accounts: PlatformAccount[]) => void;
  toggleAccount: (accountId: number) => void;
  selectAllAccounts: () => void;
  deselectAllAccounts: () => void;
  updateTask: (task: StatusUpdate) => void;
  setTasks: (tasks: StatusUpdate[]) => void;
  setIsPublishing: (value: boolean) => void;
  setCurrentArticleId: (id: number | null) => void;
  setPublishError: (error: string | null) => void;
  resetForm: () => void;
}

export const useStore = create<AppState>((set, get) => ({
  title: '',
  content: '',
  coverImage: null,
  images: [],
  tags: [],
  selectedAccountIds: [],
  accounts: [],
  tasks: {},
  isPublishing: false,
  currentArticleId: null,
  publishError: null,

  setTitle: (title) => set({ title }),
  setContent: (content) => set({ content }),
  setCoverImage: (coverImage) => set({ coverImage }),

  addImage: (url) => set((state) => ({
    images: [...state.images, url],
  })),

  removeImage: (url) => set((state) => ({
    images: state.images.filter((img) => img !== url),
  })),

  addTag: (tag) => set((state) => {
    const trimmed = tag.trim();
    if (!trimmed || state.tags.includes(trimmed)) return state;
    return { tags: [...state.tags, trimmed] };
  }),

  removeTag: (index) => set((state) => ({
    tags: state.tags.filter((_, i) => i !== index),
  })),

  setAccounts: (accounts) => set({ accounts }),

  toggleAccount: (accountId) => set((state) => ({
    selectedAccountIds: state.selectedAccountIds.includes(accountId)
      ? state.selectedAccountIds.filter((id) => id !== accountId)
      : [...state.selectedAccountIds, accountId],
  })),

  selectAllAccounts: () => set((state) => ({
    selectedAccountIds: state.accounts.map((a) => a.id),
  })),

  deselectAllAccounts: () => set({ selectedAccountIds: [] }),

  updateTask: (task) => set((state) => ({
    tasks: {
      ...state.tasks,
      [task.task_id]: {
        ...state.tasks[task.task_id],
        ...task,
      },
    },
  })),

  setTasks: (tasks) => set(() => {
    const taskMap: Record<number, StatusUpdate> = {};
    tasks.forEach((task) => {
      taskMap[task.task_id] = task;
    });
    return { tasks: taskMap };
  }),

  setIsPublishing: (isPublishing) => set({ isPublishing }),
  setCurrentArticleId: (currentArticleId) => set({ currentArticleId }),
  setPublishError: (publishError) => set({ publishError }),

  resetForm: () => set({
    title: '',
    content: '',
    coverImage: null,
    images: [],
    tags: [],
    selectedAccountIds: [],
    isPublishing: false,
    currentArticleId: null,
    publishError: null,
  }),
}));

export const selectTasksArray = (state: AppState): StatusUpdate[] => {
  return Object.values(state.tasks).sort((a, b) => {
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
    return statusOrder[a.status] - statusOrder[b.status];
  });
};
