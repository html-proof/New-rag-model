import React, { useState, KeyboardEvent, ChangeEvent } from 'react';
import { Send, Square, Paperclip } from 'lucide-react';

interface ChatInputProps {
  onSend: (text: string) => void;
  onStop: () => void;
  isStreaming: boolean;
}

export default function ChatInput({ onSend, onStop, isStreaming }: ChatInputProps) {
  const [inputText, setInputText] = useState('');

  const handleSend = () => {
    if (isStreaming) {
      onStop();
      return;
    }
    if (!inputText.trim()) return;
    onSend(inputText);
    setInputText('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
  };

  return (
    <div className="border bg-card rounded-2xl p-2.5 shadow-md flex items-end gap-2 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 transition-all">
      {/* Visual Attachment Icon */}
      <button 
        type="button"
        className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        title="Upload attachments"
      >
        <Paperclip className="h-4 w-4" />
      </button>

      {/* Text input area */}
      <textarea
        value={inputText}
        onChange={handleTextChange}
        onKeyDown={handleKeyDown}
        placeholder={isStreaming ? "Gemini is typing..." : "Ask your knowledge base anything..."}
        disabled={isStreaming}
        rows={1}
        className="w-full bg-transparent resize-none border-0 outline-none text-sm py-1.5 px-2 text-foreground placeholder:text-muted-foreground max-h-24 min-h-[36px]"
      />

      {/* Action Button */}
      <button
        onClick={handleSend}
        disabled={!isStreaming && !inputText.trim()}
        className={`p-2.5 rounded-xl transition-all shadow-md shrink-0 flex items-center justify-center
          ${isStreaming 
            ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' 
            : 'bg-primary text-primary-foreground hover:bg-primary/95 disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none'
          }
        `}
      >
        {isStreaming ? (
          <Square className="h-4 w-4 fill-current" />
        ) : (
          <Send className="h-4 w-4" />
        )}
      </button>
    </div>
  );
}
