import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Files, 
  MessageSquare, 
  Database, 
  HardDrive, 
  Plus, 
  Clock, 
  ArrowRight,
  TrendingUp
} from 'lucide-react';
import { useDocumentStore } from '../store/documentStore.js';
import { useChatStore } from '../store/chatStore.js';

export default function Home() {
  const { documents, stats, fetchDocuments, fetchStats, isLoadingDocuments } = useDocumentStore();
  const { sessions, fetchSessions } = useChatStore();

  useEffect(() => {
    fetchDocuments();
    fetchSessions();
    fetchStats();
  }, [fetchDocuments, fetchSessions, fetchStats]);

  // Format bytes to readable size
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const statCards = [
    { title: "Total Documents", value: stats.documentsCount, icon: Files, color: "text-blue-500", bg: "bg-blue-500/10" },
    { title: "Chats Sessions", value: stats.chatsCount, icon: MessageSquare, color: "text-indigo-500", bg: "bg-indigo-500/10" },
    { title: "Indexed Chunks", value: stats.chunksCount, icon: Database, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { title: "Storage Space", value: formatBytes(stats.storageBytes), icon: HardDrive, color: "text-amber-500", bg: "bg-amber-500/10" },
  ];

  return (
    <div className="p-4 md:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-transparent border rounded-2xl p-6 shadow-sm">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            Welcome to your Knowledge Base
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm md:text-base">
            Upload document sources and let Gemini 2.5 Flash query, extract, and ground answers.
          </p>
        </div>
        <Link
          to="/documents"
          className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2.5 rounded-xl font-medium shadow-md hover:bg-primary/90 transition-all text-sm"
        >
          <Plus className="h-4 w-4" />
          Add Documents
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className="bg-card border rounded-xl p-5 shadow-sm hover:shadow-md transition-all flex items-center justify-between group">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{stat.title}</p>
                <h3 className="text-2xl font-bold text-foreground tracking-tight">{stat.value}</h3>
              </div>
              <div className={`p-3 rounded-lg ${stat.bg} ${stat.color} group-hover:scale-110 transition-transform`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Splits */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Uploads */}
        <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4 lg:col-span-2">
          <div className="flex justify-between items-center pb-2 border-b">
            <h2 className="font-bold text-lg text-foreground flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-500" />
              Recent Documents
            </h2>
            <Link to="/documents" className="text-xs text-primary hover:underline flex items-center gap-1">
              View All
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {isLoadingDocuments ? (
            <div className="space-y-3 py-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-12 bg-muted/50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : documents.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground text-sm">
              No files uploaded yet. Add a PDF or text file to start.
            </div>
          ) : (
            <div className="divide-y max-h-[280px] overflow-y-auto pr-1">
              {documents.slice(0, 5).map((doc) => (
                <div key={doc.id} className="py-3 flex justify-between items-center first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-foreground truncate">{doc.filename}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{formatBytes(doc.size)} • {new Date(doc.createdAt).toLocaleDateString()}</p>
                  </div>
                  <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold shadow-sm
                    ${doc.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : ''}
                    ${doc.status === 'PROCESSING' ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20 animate-pulse' : ''}
                    ${doc.status === 'PENDING' ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20' : ''}
                    ${doc.status === 'FAILED' ? 'bg-destructive/10 text-destructive border border-destructive/20' : ''}
                  `}>
                    {doc.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Chat Thread */}
        <div className="bg-card border rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center pb-2 border-b">
            <h2 className="font-bold text-lg text-foreground flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-indigo-500" />
              Recent Conversations
            </h2>
            <Link to="/chat" className="text-xs text-primary hover:underline flex items-center gap-1">
              Chat
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {sessions.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground text-sm flex flex-col items-center gap-3">
              <span>No past chat sessions found.</span>
              <Link
                to="/chat"
                className="bg-secondary text-secondary-foreground hover:bg-secondary/80 px-3 py-1.5 rounded-lg text-xs font-semibold"
              >
                Start New Chat
              </Link>
            </div>
          ) : (
            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
              {sessions.slice(0, 5).map((session) => (
                <Link
                  key={session.id}
                  to="/chat"
                  className="block p-3 rounded-lg border hover:bg-secondary hover:border-primary/20 transition-all text-sm group"
                >
                  <p className="font-semibold text-foreground group-hover:text-primary truncate transition-colors">
                    {session.title || 'Untitled Thread'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(session.updatedAt).toLocaleDateString()}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
