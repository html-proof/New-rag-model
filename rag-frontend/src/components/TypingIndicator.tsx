import React from 'react';

/**
 * Standard typing dots indicator for chat streams.
 */
export default function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 bg-secondary border px-4 py-3 rounded-2xl w-fit shadow-sm">
      <div className="flex gap-1.5 items-center justify-center h-4">
        <div className="h-2 w-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
        <div className="h-2 w-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
        <div className="h-2 w-2 bg-indigo-500 rounded-full animate-bounce" />
      </div>
      <span className="text-xs text-muted-foreground ml-2 font-medium">Retrieving context & reasoning...</span>
    </div>
  );
}
