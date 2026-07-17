import React from 'react';
import { 
  FileText, 
  Trash2, 
  Loader2, 
  AlertCircle,
  FileCode
} from 'lucide-react';

interface Document {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  errorMessage: string | null;
  createdAt: string;
}

interface DocumentCardProps {
  document: Document;
  onDelete: (id: string) => void;
}

export default function DocumentCard({ document, onDelete }: DocumentCardProps) {
  
  // Format bytes to readable size
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Get file type icon
  const getFileIcon = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') {
      return <FileText className="h-8 w-8 text-rose-500" />;
    } else if (ext === 'docx') {
      return <FileText className="h-8 w-8 text-blue-500" />;
    } else if (ext === 'md') {
      return <FileCode className="h-8 w-8 text-emerald-500" />;
    }
    return <FileText className="h-8 w-8 text-muted-foreground" />;
  };

  return (
    <div className="bg-card border rounded-xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group h-40">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-lg bg-secondary shrink-0">
            {getFileIcon(document.filename)}
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-sm text-foreground truncate" title={document.filename}>
              {document.filename}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">{formatBytes(document.size)}</p>
          </div>
        </div>

        {/* Delete Trigger */}
        <button
          onClick={() => onDelete(document.id)}
          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
          aria-label="Delete document"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center justify-between mt-4 pt-3 border-t">
        <span className="text-[10px] text-muted-foreground">
          {new Date(document.createdAt).toLocaleDateString()}
        </span>

        {/* Status Indicators */}
        <div className="flex items-center gap-1.5">
          {document.status === 'COMPLETED' && (
            <span className="text-[10px] bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-2 py-0.5 rounded-full font-medium shadow-sm">
              Ready
            </span>
          )}
          {document.status === 'PROCESSING' && (
            <span className="text-[10px] bg-blue-500/10 text-blue-600 border border-blue-500/20 px-2 py-0.5 rounded-full font-medium shadow-sm flex items-center gap-1 animate-pulse">
              <Loader2 className="h-3 w-3 animate-spin" />
              Indexing
            </span>
          )}
          {document.status === 'PENDING' && (
            <span className="text-[10px] bg-amber-500/10 text-amber-600 border border-amber-500/20 px-2 py-0.5 rounded-full font-medium shadow-sm flex items-center gap-1">
              Queued
            </span>
          )}
          {document.status === 'FAILED' && (
            <span 
              className="text-[10px] bg-destructive/10 text-destructive border border-destructive/20 px-2 py-0.5 rounded-full font-medium shadow-sm flex items-center gap-1 cursor-help"
              title={document.errorMessage || 'Unknown error during ingestion'}
            >
              <AlertCircle className="h-3 w-3" />
              Failed
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
