import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, Menu, Moon, PanelLeftOpen, Plus, Sun } from 'lucide-react';
import type { ChatMessage, Conversation, ThemeMode } from './types/chat.ts';
import {
  createId,
  generateConversationTitle,
  loadActiveConversationId,
  loadConversations,
  loadTheme,
  saveActiveConversationId,
  saveConversations,
  saveTheme,
} from './utils/storage.ts';
import { Sidebar } from './components/Sidebar.tsx';
import { WelcomeScreen } from './components/WelcomeScreen.tsx';
import { MessageBubble } from './components/MessageBubble.tsx';
import { ChatInput } from './components/ChatInput.tsx';

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations());
  const [activeId, setActiveId] = useState<string | null>(() => {
    const stored = loadConversations();
    const savedActiveId = loadActiveConversationId();
    if (savedActiveId && stored.some((c) => c.id === savedActiveId)) {
      return savedActiveId;
    }
    return stored[0]?.id ?? null;
  });
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const isLoading = streamingMessageId !== null;

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Persist conversations
  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  // Persist active conversation ID
  useEffect(() => {
    saveActiveConversationId(activeId);
  }, [activeId]);

  // Abort any pending stream on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior, block: 'end' });
  }, []);

  // Auto-scroll when messages change or stream progresses
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) {
      return;
    }
    const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    if (distanceFromBottom < 180 || isLoading) {
      scrollToBottom(isLoading ? 'auto' : 'smooth');
    }
  }, [activeConversation?.messages, isLoading, scrollToBottom]);

  const handleScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) {
      return;
    }
    const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    setShowScrollBottom(distanceFromBottom > 180);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleNewChat = () => {
    if (isLoading) {
      return;
    }
    setActiveId(null);
  };

  const handleSelectConversation = (id: string) => {
    if (isLoading) {
      return;
    }
    setActiveId(id);
  };

  const handleDeleteConversation = (id: string) => {
    if (isLoading && activeId === id) {
      return;
    }
    const remaining = conversations.filter((c) => c.id !== id);
    setConversations(remaining);
    if (activeId === id) {
      setActiveId(remaining[0]?.id ?? null);
    }
  };

  const handleClearHistory = () => {
    if (isLoading) {
      return;
    }
    setConversations([]);
    setActiveId(null);
  };

  const streamAssistantReply = useCallback(
    async (
      conversationId: string,
      historyForApi: Array<{ role: 'user' | 'assistant'; content: string }>,
      assistantMessageId: string
    ) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setStreamingMessageId(assistantMessageId);

      const updateAssistantMessage = (updater: (msg: ChatMessage) => ChatMessage) => {
        setConversations((prev) =>
          prev.map((conv) => {
            if (conv.id !== conversationId) {
              return conv;
            }
            return {
              ...conv,
              updatedAt: Date.now(),
              messages: conv.messages.map((m) => (m.id === assistantMessageId ? updater(m) : m)),
            };
          })
        );
      };

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: historyForApi }),
          signal: controller.signal,
        });

        if (!response.ok) {
          let errMsg = `Request failed with status ${response.status}.`;
          try {
            const errJson = await response.json();
            if (errJson?.error) {
              errMsg = errJson.error;
            }
          } catch {
            // Keep default error message
          }
          updateAssistantMessage((m) => ({ ...m, error: errMsg }));
          return;
        }

        if (!response.body) {
          updateAssistantMessage((m) => ({
            ...m,
            error: 'Streaming response was empty. Please try again.',
          }));
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let receivedAnyContent = false;
        let receivedError = false;

        const processEventChunk = (eventChunk: string) => {
          const lines = eventChunk.split('\n');
          for (const line of lines) {
            if (!line.startsWith('data:')) {
              continue;
            }
            const jsonPayload = line.slice(5).trim();
            if (!jsonPayload) {
              continue;
            }
            try {
              const parsed = JSON.parse(jsonPayload) as {
                type?: string;
                text?: string;
                error?: string;
              };
              if (parsed.type === 'chunk' && typeof parsed.text === 'string') {
                receivedAnyContent = true;
                updateAssistantMessage((m) => ({
                  ...m,
                  content: m.content + parsed.text,
                }));
              } else if (parsed.type === 'error') {
                receivedError = true;
                updateAssistantMessage((m) => ({
                  ...m,
                  error: parsed.error || 'An unexpected error occurred while generating the answer.',
                }));
              }
            } catch {
              // Ignore malformed partial SSE frames
            }
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) {
            buffer += decoder.decode();
            if (buffer.trim()) {
              processEventChunk(buffer);
            }
            break;
          }
          buffer += decoder.decode(value, { stream: true });

          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';

          for (const eventChunk of events) {
            processEventChunk(eventChunk);
          }
        }

        if (!controller.signal.aborted && !receivedAnyContent && !receivedError) {
          updateAssistantMessage((m) => ({
            ...m,
            error: 'The connection closed before receiving a response. Please try again.',
          }));
        }
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          err instanceof Error && err.message
            ? `Network error: ${err.message}. Please check your connection and try again.`
            : 'Unable to reach NOVA AI server. Please try again.';
        updateAssistantMessage((m) => ({ ...m, error: message }));
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setStreamingMessageId((current) => (current === assistantMessageId ? null : current));
      }
    },
    []
  );

  const handleSendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) {
      return;
    }

    const now = Date.now();
    const userMessage: ChatMessage = {
      id: createId(),
      role: 'user',
      content: trimmed,
      timestamp: now,
    };
    const assistantMessageId = createId();
    const assistantPlaceholder: ChatMessage = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: now,
    };

    let targetConversationId = activeId;
    let historyForApi: Array<{ role: 'user' | 'assistant'; content: string }> = [];

    if (!activeConversation) {
      const newId = createId();
      targetConversationId = newId;
      const newConv: Conversation = {
        id: newId,
        title: generateConversationTitle(trimmed),
        createdAt: now,
        updatedAt: now,
        messages: [userMessage, assistantPlaceholder],
      };
      historyForApi = [{ role: 'user', content: trimmed }];
      setConversations((prev) => [newConv, ...prev]);
      setActiveId(newId);
    } else {
      targetConversationId = activeConversation.id;
      const priorValidMessages = activeConversation.messages
        .filter((m) => m.content.trim().length > 0 && !m.error)
        .map((m) => ({ role: m.role, content: m.content }));
      historyForApi = [...priorValidMessages, { role: 'user', content: trimmed }];

      setConversations((prev) => {
        const updated = prev.map((conv) => {
          if (conv.id !== activeConversation.id) {
            return conv;
          }
          const isFirstUserMsg = conv.messages.length === 0;
          return {
            ...conv,
            title: isFirstUserMsg ? generateConversationTitle(trimmed) : conv.title,
            updatedAt: now,
            messages: [...conv.messages, userMessage, assistantPlaceholder],
          };
        });
        return [...updated].sort((a, b) => b.updatedAt - a.updatedAt);
      });
    }

    if (targetConversationId) {
      await streamAssistantReply(targetConversationId, historyForApi, assistantMessageId);
    }
  };

  const handleRegenerateOrRetry = async (assistantMessageIndex: number) => {
    if (!activeConversation || isLoading) {
      return;
    }

    const targetMessage = activeConversation.messages[assistantMessageIndex];
    if (!targetMessage || targetMessage.role !== 'assistant') {
      return;
    }

    // Build history up to the user message right before this assistant message
    const precedingMessages = activeConversation.messages.slice(0, assistantMessageIndex);
    const historyForApi = precedingMessages
      .filter((m) => m.content.trim().length > 0 && !m.error)
      .map((m) => ({ role: m.role, content: m.content }));

    if (historyForApi.length === 0 || historyForApi[historyForApi.length - 1].role !== 'user') {
      return;
    }

    const now = Date.now();
    // Reset this assistant message and drop any subsequent messages if regenerating an earlier turn
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== activeConversation.id) {
          return conv;
        }
        const kept = conv.messages.slice(0, assistantMessageIndex);
        return {
          ...conv,
          updatedAt: now,
          messages: [
            ...kept,
            {
              ...targetMessage,
              content: '',
              error: undefined,
              timestamp: now,
            },
          ],
        };
      })
    );

    await streamAssistantReply(activeConversation.id, historyForApi, targetMessage.id);
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-white dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        isDesktopOpen={isDesktopSidebarOpen}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onToggleDesktop={() => setIsDesktopSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        onClearHistory={handleClearHistory}
        isLoading={isLoading}
      />

      {/* Main Chat Column */}
      <div className="flex flex-1 flex-col min-w-0 h-full bg-white dark:bg-[#0F172A]">
        {/* Top Bar */}
        <header className="h-14 flex items-center justify-between gap-4 px-3 sm:px-6 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#0F172A]/85 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer shrink-0"
              aria-label="Open conversation sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Desktop expand sidebar button when collapsed */}
            {!isDesktopSidebarOpen && (
              <button
                type="button"
                onClick={() => setIsDesktopSidebarOpen(true)}
                className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer shrink-0"
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}

            <h2 className="text-sm font-semibold tracking-tight text-slate-800 dark:text-slate-100 truncate">
              {activeConversation ? activeConversation.title : 'NOVA AI'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeConversation && (
              <button
                type="button"
                onClick={handleNewChat}
                disabled={isLoading}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                aria-label="Start new chat"
              >
                <Plus className="w-4 h-4" />
                <span>New</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 px-3 min-h-[38px] rounded-lg border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Scrollable Chat Viewport */}
        <main
          ref={messagesContainerRef}
          onScroll={handleScroll}
          className="relative flex-1 overflow-y-auto bg-slate-50/40 dark:bg-[#0F172A]"
        >
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <WelcomeScreen onSelectPrompt={handleSendMessage} disabled={isLoading} />
          ) : (
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-7">
              {activeConversation.messages.map((msg, index) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isStreaming={msg.id === streamingMessageId}
                  isGeneratingAny={isLoading}
                  onRegenerate={
                    msg.role === 'assistant'
                      ? () => handleRegenerateOrRetry(index)
                      : undefined
                  }
                  onRetry={
                    msg.role === 'assistant' && msg.error
                      ? () => handleRegenerateOrRetry(index)
                      : undefined
                  }
                />
              ))}
              <div ref={messagesEndRef} className="h-2" />
            </div>
          )}

          {showScrollBottom && activeConversation && activeConversation.messages.length > 0 && (
            <div className="sticky bottom-4 flex justify-center pointer-events-none">
              <button
                type="button"
                onClick={() => scrollToBottom('smooth')}
                className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-800/95 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-md hover:bg-slate-50 dark:hover:bg-slate-700 transition-all cursor-pointer"
                aria-label="Scroll to latest messages"
              >
                <ArrowDown className="w-3.5 h-3.5" />
                <span>Latest messages</span>
              </button>
            </div>
          )}
        </main>

        {/* Bottom Message Composer */}
        <ChatInput onSend={handleSendMessage} isLoading={isLoading} />
      </div>
    </div>
  );
}
