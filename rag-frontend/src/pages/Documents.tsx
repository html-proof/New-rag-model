import React, { useEffect, useState } from 'react';
import { Files, Search, AlertCircle } from 'lucide-react';
import { useDocumentStore } from '../store/documentStore.js';
import UploadArea from '../components/UploadArea.tsx';
import UploadProgress from '../components/UploadProgress.tsx';
import DocumentCard from '../components/DocumentCard.tsx';

export default function Documents() {
  const { 
    documents, 
    uploadProgress, 
    isLoadingDocuments, 
    error, 
    fetchDocuments, 
    uploadFile, 
    deleteDocument 
  } = useDocumentStore();

  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchDocuments();
    
    // Poll documents list every 10 seconds to update processing status in the background
    const interval = setInterval(() => {
      fetchDocuments();
    }, 10000);

    return () => clearInterval(interval);
  }, [fetchDocuments]);

  // Handle uploading files selected via drag/drop or browser
  const handleFilesSelected = async (files: File[]) => {
    for (const file of files) {
      await uploadFile(file);
    }
  };

  // Filter documents based on Search Input
  const filteredDocuments = documents.filter((doc) =>
    doc.filename.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Files className="h-7 w-7 text-indigo-500" />
          Document Library
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm md:text-base">
          Ingest sources into the vector store. Uploaded text is segmented and embedded instantly for retrieval.
        </p>
      </div>

      {/* Global Error Banner */}
      {error && (
        <div className="flex items-center gap-2 text-sm bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-xl">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Upload Panels */}
        <div className="space-y-4 lg:col-span-1">
          <UploadArea onFilesSelected={handleFilesSelected} />
          <UploadProgress progressMap={uploadProgress} />
        </div>

        {/* Files Library List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Search Inputs */}
          <div className="flex items-center gap-2 border bg-card rounded-xl px-3 py-2 w-full focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 transition-all shadow-sm">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search documents by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent border-0 outline-none text-sm w-full text-foreground placeholder:text-muted-foreground"
            />
          </div>

          {/* Grid display */}
          {isLoadingDocuments && documents.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2, 4].map((n) => (
                <div key={n} className="h-40 bg-muted/40 border rounded-xl animate-pulse" />
              ))}
            </div>
          ) : filteredDocuments.length === 0 ? (
            <div className="text-center py-16 border border-dashed rounded-xl bg-card text-muted-foreground text-sm space-y-2">
              <p className="font-semibold text-foreground">No documents found</p>
              <p className="text-xs">
                {searchQuery ? "Try a different search query." : "Upload a PDF or Markdown file to populate your library."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredDocuments.map((doc) => (
                <DocumentCard
                  key={doc.id}
                  document={doc}
                  onDelete={deleteDocument}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
