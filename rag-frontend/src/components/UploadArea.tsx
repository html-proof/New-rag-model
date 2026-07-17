import React, { useState, useRef } from 'react';
import { UploadCloud, AlertCircle } from 'lucide-react';
import { cn } from '../utils/tailwind.js';

interface UploadAreaProps {
  onFilesSelected: (files: File[]) => void;
  className?: string;
}

export default function UploadArea({ onFilesSelected, className }: UploadAreaProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const allowedExts = ['.pdf', '.docx', '.txt', '.md'];

  const validateFiles = (files: File[]): File[] => {
    const valid: File[] = [];
    for (const file of files) {
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      if (allowedExts.includes(ext)) {
        valid.push(file);
      } else {
        setErrorMessage(`File ${file.name} is not supported. Only PDF, DOCX, TXT, or Markdown are allowed.`);
        setTimeout(() => setErrorMessage(null), 5000);
      }
    }
    return valid;
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFiles = Array.from(e.dataTransfer.files);
      const validFiles = validateFiles(droppedFiles);
      if (validFiles.length > 0) {
        onFilesSelected(validFiles);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files);
      const validFiles = validateFiles(selectedFiles);
      if (validFiles.length > 0) {
        onFilesSelected(validFiles);
      }
    }
  };

  const triggerInputClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={triggerInputClick}
        className={cn(
          "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[220px]",
          isDragging 
            ? "border-primary bg-primary/5 scale-[0.99] shadow-inner" 
            : "border-muted-foreground/35 bg-card hover:bg-secondary/40 hover:border-primary/50",
          className
        )}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          multiple
          accept=".pdf,.docx,.txt,.md"
        />
        
        <div className={cn(
          "p-4 rounded-full bg-secondary text-muted-foreground mb-4 transition-transform duration-300",
          isDragging ? "scale-110 text-primary bg-primary/10" : ""
        )}>
          <UploadCloud className="h-10 w-10" />
        </div>
        
        <p className="font-semibold text-base text-foreground">
          Drag & Drop files here, or <span className="text-primary hover:underline">browse</span>
        </p>
        <p className="text-xs text-muted-foreground mt-2">
          Supports PDF, DOCX, TXT, and Markdown files up to 20MB
        </p>
      </div>

      {errorMessage && (
        <div className="flex items-center gap-2 text-xs bg-destructive/10 border border-destructive/20 text-destructive p-3 rounded-lg animate-pulse">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {errorMessage}
        </div>
      )}
    </div>
  );
}
