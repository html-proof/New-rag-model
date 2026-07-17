import React from 'react';
import { Menu, Search, User, ShieldCheck } from 'lucide-react';
import ThemeToggle from './ThemeToggle.tsx';
import { useAuthStore } from '../store/authStore.js';

interface NavbarProps {
  onMenuToggle?: () => void;
}

export default function Navbar({ onMenuToggle }: NavbarProps) {
  const { user } = useAuthStore();

  return (
    <header className="flex h-16 items-center justify-between border-b bg-card px-4 md:px-6 shadow-sm z-10 sticky top-0">
      {/* Mobile Sidebar Trigger */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuToggle}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary md:hidden transition-all"
          aria-label="Toggle Sidebar Menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Global Search Bar Approximation */}
        <div className="hidden sm:flex items-center gap-2 border bg-muted/40 rounded-full px-3 py-1.5 w-64 md:w-80 group focus-within:border-primary focus-within:bg-background transition-all">
          <Search className="h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <input
            type="text"
            placeholder="Search index or files..."
            className="bg-transparent border-0 outline-none text-sm w-full text-foreground placeholder:text-muted-foreground"
          />
        </div>
      </div>

      {/* Action Items */}
      <div className="flex items-center gap-4">
        {/* Health status badge */}
        <div className="hidden md:flex items-center gap-1.5 border border-emerald-500/20 bg-emerald-500/10 text-emerald-500 text-xs px-2.5 py-1 rounded-full font-medium shadow-sm animate-pulse-slow">
          <ShieldCheck className="h-3.5 w-3.5" />
          Secure Node API
        </div>

        {/* Dark/Light Switcher */}
        <ThemeToggle />

        {/* Profile Circle */}
        {user && (
          <div className="flex items-center gap-2 pl-2 border-l">
            <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white text-sm font-semibold select-none shadow-md">
              {user.email.substring(0, 2).toUpperCase()}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
