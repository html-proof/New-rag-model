import React from 'react';
import { BookOpen, FileText } from 'lucide-react';

interface Source {
  filename: string;
  page: number;
}

interface SourceListProps {
  sources?: Source[];
}

export default function SourceList({ sources }: SourceListProps) {
  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-4 pt-3 border-t space-y-2">
      <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 select-none">
        <BookOpen className="h-3.5 w-3.5" />
        Grounded Citations ({sources.length})
      </p>
      
      <div className="flex flex-wrap gap-2">
        {sources.map((src, idx) => (
          <div
            key={idx}
            className="flex items-center gap-1.5 bg-secondary hover:bg-secondary/80 border text-[11px] text-foreground font-medium px-2.5 py-1 rounded-full shadow-sm select-none transition-colors"
          >
            <FileText className="h-3 w-3 text-indigo-500 shrink-0" />
            <span className="truncate max-w-[120px]" title={src.filename}>
              {src.filename}
            </span>
            <span className="text-[10px] bg-background border border-border px-1.5 py-0.25 rounded-md text-muted-foreground font-semibold">
              P. {src.page}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
