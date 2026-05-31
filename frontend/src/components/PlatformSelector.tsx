import { Check, Users, CheckSquare, Square } from 'lucide-react';
import { useStore } from '@/store';
import { PLATFORM_ICONS } from '@/types';
import { cn } from '@/lib/utils';

export default function PlatformSelector() {
  const {
    accounts,
    selectedAccountIds,
    isPublishing,
    toggleAccount,
    selectAllAccounts,
    deselectAllAccounts,
  } = useStore();

  const allSelected = accounts.length > 0 && selectedAccountIds.length === accounts.length;
  const someSelected = selectedAccountIds.length > 0 && selectedAccountIds.length < accounts.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      deselectAllAccounts();
    } else {
      selectAllAccounts();
    }
  };

  return (
    <div className="h-full flex flex-col bg-white rounded-2xl shadow-lg overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-purple-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-gray-800">发布平台</h2>
            <span className="px-2 py-0.5 text-xs font-medium bg-indigo-100 text-indigo-600 rounded-full">
              {selectedAccountIds.length}/{accounts.length}
            </span>
          </div>
          <button
            onClick={toggleSelectAll}
            disabled={isPublishing || accounts.length === 0}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg',
              'transition-all duration-200',
              allSelected || someSelected
                ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
              (isPublishing || accounts.length === 0) && 'opacity-50 cursor-not-allowed'
            )}
          >
            {allSelected ? (
              <CheckSquare className="w-4 h-4" />
            ) : someSelected ? (
              <div className="w-4 h-4 flex items-center justify-center">
                <div className="w-2.5 h-0.5 bg-current rounded" />
              </div>
            ) : (
              <Square className="w-4 h-4" />
            )}
            {allSelected ? '取消全选' : '全选'}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {accounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <Users className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm">暂无平台账号</p>
          </div>
        ) : (
          <div className="space-y-3">
            {accounts.map((account) => {
              const isSelected = selectedAccountIds.includes(account.id);
              const icon = PLATFORM_ICONS[account.platform_type] || '📱';

              return (
                <div
                  key={account.id}
                  onClick={() => !isPublishing && toggleAccount(account.id)}
                  className={cn(
                    'relative p-4 rounded-xl border-2 cursor-pointer',
                    'transition-all duration-200 ease-out',
                    'hover:shadow-md hover:-translate-y-0.5',
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50/50 shadow-sm'
                      : 'border-gray-100 bg-white hover:border-gray-200',
                    isPublishing && 'cursor-not-allowed opacity-60 hover:translate-y-0 hover:shadow-none'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'w-12 h-12 rounded-xl flex items-center justify-center text-2xl',
                        'transition-all duration-200',
                        isSelected ? 'bg-indigo-100 scale-105' : 'bg-gray-50'
                      )}
                    >
                      {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-800 truncate">
                          {account.platform_name}
                        </h3>
                        {account.is_active === 1 ? (
                          <span className="px-2 py-0.5 text-xs font-medium bg-green-100 text-green-600 rounded-full">
                            正常
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 text-xs font-medium bg-red-100 text-red-600 rounded-full">
                            异常
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 truncate mt-0.5">
                        {account.username}
                      </p>
                    </div>
                    <div
                      className={cn(
                        'w-6 h-6 rounded-full border-2 flex items-center justify-center',
                        'transition-all duration-200',
                        isSelected
                          ? 'border-indigo-500 bg-indigo-500 scale-110'
                          : 'border-gray-300 bg-white'
                      )}
                    >
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-white animate-pulse" />
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <div className="absolute top-0 right-0 w-0 h-0 border-t-[24px] border-t-indigo-500 border-l-[24px] border-l-transparent rounded-tr-xl">
                      <Check className="absolute -top-[22px] right-[2px] w-3.5 h-3.5 text-white" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
