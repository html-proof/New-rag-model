import React from 'react';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

interface UploadProgressProps {
  progressMap: { [filename: string]: number };
}

export default function UploadProgress({ progressMap }: UploadProgressProps) {
  const fileEntries = Object.entries(progressMap);

  if (fileEntries.length === 0) return null;

  return (
    <div className="bg-card border rounded-xl p-4 shadow-sm space-y-3">
      <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        Upload Queue
      </h3>
      
      <div className="space-y-3 max-h-[160px] overflow-y-auto pr-1">
        {fileEntries.map(([filename, progress]) => (
          <div key={filename} className="space-y-1.5 text-xs">
            <div className="flex justify-between items-center text-foreground font-medium">
              <span className="truncate max-w-[70%]">{filename}</span>
              <span className="shrink-0 font-semibold">
                {progress === -1 ? (
                  <span className="text-destructive flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Failed
                  </span>
                ) : progress === 100 ? (
                  <span className="text-emerald-500 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Uploaded
                  </span>
                ) : (
                  `${progress}%`
                )}
              </span>
            </div>

            {/* Ingestion status description */}
            <div className="flex justify-between items-center text-[10px] text-muted-foreground">
              {progress === -1 ? (
                <span>Invalid type or size exceeded</span>
              ) : progress === 100 ? (
                <span className="animate-pulse flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                  <Loader2 className="h-2.5 w-2.5 animate-spin" />
                  Embedding vectors in Chroma...
                </span>
              ) : (
                <span>Uploading file...</span>
              )}
            </div>

            {/* Progress Bar Container */}
            <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  progress === -1 
                    ? 'bg-destructive' 
                    : progress === 100 
                      ? 'bg-emerald-500' 
                      : 'bg-primary'
                }`}
                style={{ width: `${progress === -1 ? 100 : progress}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
