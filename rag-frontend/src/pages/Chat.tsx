import React, { useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  Plus, 
  Trash2, 
  Bot, 
  Clock,
  Sparkles
} from 'lucide-react';
import { useChatStore } from '../store/chatStore.js';
import ChatMessage from '../components/ChatMessage.tsx';
import ChatInput from '../components/ChatInput.tsx';
import TypingIndicator from '../components/TypingIndicator.tsx';

export default function Chat() {
  const {
    sessions,
    messages,
    activeSessionId,
    isStreaming,
    isLoadingMessages,
    error,
    fetchSessions,
    selectSession,
    createNewSession,
    deleteSession,
    sendMessage,
    stopStreaming,
  } = useChatStore();

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Load threads on mount
  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  // Scroll to bottom when messages list updates or active streaming changes
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  const activeSession = sessions.find((s) => s.id === activeSessionId);

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-background">
      {/* 1. Sidebar Threads (hidden on mobile, standard on md) */}
      <aside className="hidden md:flex flex-col w-64 border-r bg-card text-card-foreground shrink-0 h-full">
        {/* Sidebar Header */}
        <div className="p-3 border-b">
          <button
            onClick={createNewSession}
            className="flex items-center justify-center gap-2 w-full bg-primary hover:bg-primary/95 text-primary-foreground font-semibold px-3 py-2.5 rounded-xl shadow transition-colors text-sm"
          >
            <Plus className="h-4 w-4" />
            New Thread
          </button>
        </div>

        {/* Previous threads list */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground uppercase px-3 py-2 flex items-center gap-1.5 select-none">
            <Clock className="h-3.5 w-3.5" />
            History Threads
          </p>

          {sessions.length === 0 ? (
            <p className="text-xs text-muted-foreground italic px-3 py-4 text-center select-none">
              No threads found
            </p>
          ) : (
            sessions.map((sess) => (
              <div
                key={sess.id}
                className={`group flex items-center justify-between rounded-lg hover:bg-secondary/80 transition-all text-sm ${
                  activeSessionId === sess.id ? 'bg-secondary text-primary font-medium border border-primary/10' : ''
                }`}
              >
                <button
                  onClick={() => selectSession(sess.id)}
                  className="flex-1 text-left px-3 py-2.5 truncate text-foreground/80 hover:text-foreground"
                  title={sess.title}
                >
                  {sess.title || 'Untitled Thread'}
                </button>
                
                {/* Delete thread */}
                <button
                  onClick={() => deleteSession(sess.id)}
                  className="p-1 mr-1.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                  title="Delete thread"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* 2. Main Chat Area */}
      <main className="flex-1 flex flex-col h-full bg-muted/20 relative">
        {/* Chat Area Header */}
        <header className="flex h-14 items-center justify-between border-b bg-card px-4 shrink-0 shadow-sm">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-indigo-500" />
            <h2 className="font-semibold text-sm text-foreground truncate max-w-[200px] sm:max-w-[400px]">
              {activeSession ? activeSession.title : 'New AI Conversation'}
            </h2>
          </div>
          
          {activeSession && (
            <button
              onClick={() => deleteSession(activeSession.id)}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 border px-2.5 py-1.5 rounded-lg transition-colors font-medium"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Thread
            </button>
          )}
        </header>

        {/* Messages list container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {isLoadingMessages ? (
            <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground animate-pulse">
              <Bot className="h-8 w-8 animate-bounce text-indigo-500" />
              <span className="text-xs font-semibold">Retrieving previous exchanges...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4 p-6 select-none max-w-md mx-auto">
              <div className="p-4 bg-primary/10 text-primary rounded-2xl shadow-inner border border-primary/20 animate-pulse-slow">
                <Sparkles className="h-8 w-8 text-indigo-500" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-bold text-foreground text-lg">Grounded AI Query</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Start typing to ask questions. The AI will query the vector database and answer utilizing your uploaded document context only.
                </p>
              </div>
            </div>
          ) : (
            <>
              {messages.map((message) => (
                <ChatMessage key={message.id} message={message} />
              ))}
              
              {/* Show loading typing dots if streaming has started but last message is blank */}
              {isStreaming && messages[messages.length - 1]?.role === 'USER' && (
                <TypingIndicator />
              )}
            </>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="mx-4 p-3 bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded-xl flex items-center justify-between shadow-sm animate-pulse">
            <span>{error}</span>
          </div>
        )}

        {/* Chat Input Footer */}
        <div className="p-4 bg-gradient-to-t from-background via-background/90 to-transparent shrink-0">
          <div className="max-w-3xl mx-auto">
            <ChatInput
              onSend={sendMessage}
              onStop={stopStreaming}
              isStreaming={isStreaming}
            />
            <p className="text-[10px] text-center text-muted-foreground mt-2 select-none">
              Gemini 2.5 Flash outputs can make mistakes. Grounded response references exact cited page numbers.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
