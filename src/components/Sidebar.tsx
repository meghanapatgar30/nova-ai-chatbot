import React, { useState } from 'react';
import { MessageSquare, Plus, Trash2, X, PanelLeftClose } from 'lucide-react';
import type { Conversation } from '../types/chat.ts';
import { formatRelativeDate } from '../utils/storage.ts';
import { NovaLogo } from './NovaLogo.tsx';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  isDesktopOpen: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onToggleDesktop: () => void;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onClearHistory: () => void;
  isLoading: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  activeId,
  isDesktopOpen,
  isMobileOpen,
  onCloseMobile,
  onToggleDesktop,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  onClearHistory,
  isLoading,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  const handleClearClick = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    onClearHistory();
    setConfirmClear(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full w-[276px] bg-slate-50 dark:bg-[#0B1120] border-r border-slate-200/80 dark:border-slate-800/80 select-none">
      {/* Sidebar Header: Brand + Collapse/Close */}
      <div className="h-14 flex items-center justify-between px-4 border-b border-slate-200/70 dark:border-slate-800/80 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <NovaLogo className="w-8 h-8 shadow-xs" />
          <div className="min-w-0">
            <div className="text-[14px] font-bold tracking-tight text-slate-900 dark:text-white truncate leading-tight">
              NOVA AI
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate leading-tight">
              Intelligent Assistant
            </div>
          </div>
        </div>

        {/* Mobile close button */}
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Desktop collapse button */}
        <button
          type="button"
          onClick={onToggleDesktop}
          className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-slate-800 dark:text-slate-500 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
          aria-label="Collapse sidebar"
          title="Collapse sidebar"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      {/* New Chat Button */}
      <div className="px-3 pt-3.5 pb-2">
        <button
          type="button"
          onClick={() => {
            setConfirmClear(false);
            onNewChat();
            onCloseMobile();
          }}
          disabled={isLoading}
          className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B1120]"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Conversation History List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2">
        <div className="px-2.5 pb-2 text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500">
          Conversations
        </div>

        {conversations.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800/70 text-slate-400 dark:text-slate-500 mb-3">
              <MessageSquare className="w-4 h-4" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Your conversation history will appear here once you start chatting.
            </p>
          </div>
        ) : (
          <ul className="space-y-1" role="list">
            {conversations.map((conv) => {
              const isActive = conv.id === activeId;
              return (
                <li key={conv.id} className="group relative">
                  <div
                    className={`flex items-center gap-1 rounded-xl transition-colors ${
                      isActive
                        ? 'bg-white dark:bg-slate-800/90 text-slate-900 dark:text-white border border-slate-200/90 dark:border-slate-700/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/55 dark:hover:bg-slate-800/50 border border-transparent'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectConversation(conv.id);
                        onCloseMobile();
                      }}
                      className="flex-1 min-w-0 text-left px-3 py-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-xl"
                    >
                      <div className="text-[13px] font-medium truncate">
                        {conv.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                        <span>{formatRelativeDate(conv.updatedAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{conv.messages.length} msg</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteConversation(conv.id);
                      }}
                      disabled={isLoading && isActive}
                      className="mr-1.5 inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 disabled:opacity-30 transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                      aria-label={`Delete conversation ${conv.title}`}
                      title="Delete conversation"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Sidebar Footer: Clear History */}
      <div className="p-3 border-t border-slate-200/70 dark:border-slate-800/80">
        {confirmClear ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClearClick}
              disabled={isLoading}
              className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Confirm Clear
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleClearClick}
            disabled={conversations.length === 0 || isLoading}
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50/80 dark:hover:bg-red-950/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>Clear Conversation History</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      {isDesktopOpen && (
        <aside className="hidden lg:block shrink-0 h-full">
          {sidebarContent}
        </aside>
      )}

      {/* Mobile Slide-Over Sidebar */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
