import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Loader2 } from 'lucide-react';

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSend, isLoading }) => {
  const [value, setValue] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) {
      return;
    }
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, 180);
    el.style.height = `${Math.max(nextHeight, 44)}px`;
  }, [value]);

  const submitMessage = () => {
    if (isLoading) {
      return;
    }
    const trimmed = value.trim();
    if (!trimmed) {
      setValidationError('Please enter a message before sending.');
      textareaRef.current?.focus();
      return;
    }
    setValidationError(null);
    onSend(trimmed);
    setValue('');
    if (textareaRef.current) {
      textareaRef.current.style.height = '44px';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
    if (validationError && e.target.value.trim()) {
      setValidationError(null);
    }
  };

  return (
    <div className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0F172A] px-3 sm:px-6 py-3 sm:py-4">
      <div className="max-w-3xl mx-auto">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitMessage();
          }}
          className={`flex items-end gap-2 rounded-2xl border bg-slate-50/90 dark:bg-slate-900/90 p-2 shadow-xs transition-all ${
            validationError
              ? 'border-red-400 dark:border-red-500/70 ring-2 ring-red-500/15'
              : 'border-slate-200/90 dark:border-slate-800 focus-within:border-blue-500 dark:focus-within:border-blue-500 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-blue-500/15'
          }`}
        >
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder="Message NOVA AI..."
            aria-label="Message input"
            aria-invalid={Boolean(validationError)}
            className="flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none max-h-[180px]"
          />

          <button
            type="submit"
            disabled={isLoading}
            aria-label={isLoading ? 'Generating response' : 'Send message'}
            className="inline-flex items-center justify-center gap-2 min-w-[44px] h-[42px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span className="hidden sm:inline">Thinking</span>
              </>
            ) : (
              <>
                <span className="hidden sm:inline">Send</span>
                <ArrowUp className="w-4 h-4 shrink-0" />
              </>
            )}
          </button>
        </form>

        <div className="mt-2 flex items-center justify-between px-1.5 min-h-[18px]">
          {validationError ? (
            <p className="text-xs text-red-600 dark:text-red-400" role="alert">
              {validationError}
            </p>
          ) : (
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Press Enter to send · Shift + Enter for a new line
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
