import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  MessageSquare, 
  Files, 
  Settings, 
  LogOut, 
  ChevronLeft, 
  ChevronRight,
  Database
} from 'lucide-react';
import { useAuthStore } from '../store/authStore.js';
import { cn } from '../utils/tailwind.js';

interface SidebarProps {
  className?: string;
}

export default function Sidebar({ className }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { logout, user } = useAuthStore();

  const navItems = [
    { to: '/', name: 'Dashboard', icon: LayoutDashboard },
    { to: '/chat', name: 'AI Chat', icon: MessageSquare },
    { to: '/documents', name: 'Documents', icon: Files },
    { to: '/settings', name: 'Settings', icon: Settings },
  ];

  return (
    <aside
      className={cn(
        "flex flex-col border-r bg-card h-screen text-card-foreground transition-all duration-300 relative z-20",
        isCollapsed ? "w-16" : "w-64",
        className
      )}
    >
      {/* Sidebar Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b">
        {!isCollapsed && (
          <div className="flex items-center gap-2 font-semibold text-lg text-primary">
            <Database className="h-6 w-6 animate-pulse-slow text-indigo-500" />
            <span className="bg-gradient-to-r from-indigo-500 to-purple-600 bg-clip-text text-transparent">
              RAGEngine
            </span>
          </div>
        )}
        {isCollapsed && (
          <Database className="h-6 w-6 mx-auto text-indigo-500" />
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-20 bg-background border rounded-full p-1 text-muted-foreground hover:text-foreground hover:bg-secondary shadow-sm transition-all"
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 space-y-1 p-2 mt-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group hover:bg-secondary",
                  isActive 
                    ? "bg-primary text-primary-foreground hover:bg-primary/90" 
                    : "text-muted-foreground hover:text-foreground"
                )
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!isCollapsed && <span className="truncate">{item.name}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Sidebar Footer */}
      <div className="border-t p-3 space-y-2 bg-muted/40">
        {!isCollapsed && user && (
          <div className="px-2 py-1.5 rounded-md hover:bg-secondary/40 transition-colors">
            <p className="text-xs text-muted-foreground font-semibold">Logged in as</p>
            <p className="text-sm font-medium text-foreground truncate">{user.email}</p>
          </div>
        )}
        
        <button
          onClick={() => logout()}
          className={cn(
            "flex w-full items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10 transition-all",
            isCollapsed ? "justify-center" : ""
          )}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {!isCollapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
