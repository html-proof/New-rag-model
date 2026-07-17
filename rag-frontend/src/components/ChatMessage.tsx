import React from 'react';
import { Bot, User } from 'lucide-react';
import { cn } from '../utils/tailwind.js';
import MarkdownRenderer from './MarkdownRenderer.tsx';
import SourceList from './SourceList.tsx';

interface Source {
  filename: string;
  page: number;
}

interface Message {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  sources?: Source[];
}

interface ChatMessageProps {
  message: Message;
}

export default function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'USER';

  return (
    <div
      className={cn(
        "flex w-full items-start gap-3 my-4 animate-fade-in",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {/* AI Bot Icon */}
      {!isUser && (
        <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white shrink-0 shadow-md border border-border select-none">
          <Bot className="h-4 w-4" />
        </div>
      )}

      {/* Message Bubble */}
      <div
        className={cn(
          "max-w-[85%] sm:max-w-[75%] px-4 py-3 rounded-2xl shadow-sm border",
          isUser
            ? "bg-primary text-primary-foreground border-primary rounded-tr-none text-sm font-medium"
            : "bg-card text-foreground border-border rounded-tl-none"
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
        ) : (
          <>
            {/* Show loading spinner if content is not yet generated */}
            {message.content.trim() === '' ? (
              <span className="text-xs text-muted-foreground italic select-none">Formulating response...</span>
            ) : (
              <MarkdownRenderer content={message.content} />
            )}
            
            {/* Source citations list */}
            <SourceList sources={message.sources} />
          </>
        )}
      </div>

      {/* User Initials Icon */}
      {isUser && (
        <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center text-muted-foreground font-semibold shrink-0 shadow-sm border border-border select-none text-xs">
          ME
        </div>
      )}
    </div>
  );
}
