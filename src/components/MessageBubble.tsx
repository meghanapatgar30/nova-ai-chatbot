import React, { useState } from 'react';
import { AlertCircle, Check, Copy, RefreshCw, RotateCcw } from 'lucide-react';
import type { ChatMessage } from '../types/chat.ts';
import { formatTimestamp } from '../utils/storage.ts';
import { MarkdownRenderer } from './MarkdownRenderer.tsx';
import { NovaLogo } from './NovaLogo.tsx';

interface MessageBubbleProps {
  message: ChatMessage;
  isStreaming?: boolean;
  isGeneratingAny?: boolean;
  onRegenerate?: () => void;
  onRetry?: () => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isStreaming = false,
  isGeneratingAny = false,
  onRegenerate,
  onRetry,
}) => {
  const [copied, setCopied] = useState(false);

  const isUser = message.role === 'user';
  const timeText = formatTimestamp(message.timestamp);

  const handleCopyResponse = async () => {
    if (!message.content) {
      return;
    }
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored if denied
    }
  };

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] sm:max-w-[76%] flex flex-col items-end">
          <div className="flex items-center gap-2 mb-1.5 px-1 text-xs text-slate-400 dark:text-slate-500">
            <span className="font-medium text-slate-600 dark:text-slate-300">You</span>
            <span aria-hidden="true">·</span>
            <time className="tabular-nums font-mono text-[11px]" dateTime={new Date(message.timestamp).toISOString()}>
              {timeText}
            </time>
          </div>
          <div className="rounded-2xl rounded-tr-sm px-4 py-3 bg-blue-600 text-white text-[15px] leading-relaxed shadow-xs whitespace-pre-wrap break-words">
            {message.content}
          </div>
        </div>
      </div>
    );
  }

  const showThinkingIndicator = isStreaming && !message.content && !message.error;

  return (
    <div className="flex justify-start">
      <div className="w-full max-w-[96%] sm:max-w-[88%] flex items-start gap-3">
        <NovaLogo className="w-8 h-8 mt-6 hidden sm:inline-flex shadow-xs" />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 px-0.5 text-xs text-slate-400 dark:text-slate-500">
            <NovaLogo className="w-5 h-5 rounded sm:hidden" />
            <span className="font-semibold text-slate-700 dark:text-slate-200">NOVA AI</span>
            <span aria-hidden="true">·</span>
            <time className="tabular-nums font-mono text-[11px]" dateTime={new Date(message.timestamp).toISOString()}>
              {timeText}
            </time>
          </div>

          <div className="rounded-2xl rounded-tl-sm px-4 sm:px-5 py-4 bg-white dark:bg-slate-900/90 border border-slate-200/85 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            {showThinkingIndicator ? (
              <div className="flex items-center gap-2.5 py-0.5 text-sm text-slate-500 dark:text-slate-400" role="status" aria-live="polite">
                <span>NOVA AI is thinking</span>
                <span className="inline-flex items-center gap-1" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 animate-bounce" />
                </span>
              </div>
            ) : (
              <>
                {message.content && <MarkdownRenderer content={message.content} />}

                {message.error && (
                  <div
                    className={`${
                      message.content ? 'mt-3.5 pt-3 border-t border-red-200 dark:border-red-900/50' : ''
                    } flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900/60 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300`}
                    role="alert"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
                      <span>{message.error}</span>
                    </div>
                    {onRetry && (
                      <button
                        type="button"
                        onClick={onRetry}
                        disabled={isGeneratingAny}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Action toolbar for completed AI messages */}
          {!isStreaming && message.content && !message.error && (
            <div className="mt-1.5 flex items-center gap-1 px-0.5">
              <button
                type="button"
                onClick={handleCopyResponse}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                aria-label={copied ? 'Response copied' : 'Copy response'}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              {onRegenerate && (
                <button
                  type="button"
                  onClick={onRegenerate}
                  disabled={isGeneratingAny}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/80 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  aria-label="Regenerate response"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Regenerate</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
