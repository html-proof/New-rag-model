import React from 'react';
import { Settings as SettingsIcon, Shield, User, Monitor, Eye } from 'lucide-react';
import { useAuthStore } from '../store/authStore.js';
import ThemeToggle from '../components/ThemeToggle.tsx';

export default function Settings() {
  const { user } = useAuthStore();

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <SettingsIcon className="h-7 w-7 text-indigo-500" />
          Settings
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm md:text-base">
          Configure active appearance templates, profile information, and RAG configuration parameters.
        </p>
      </div>

      <div className="bg-card border rounded-xl divide-y shadow-sm">
        {/* Appearance Settings */}
        <div className="p-5 flex justify-between items-center">
          <div className="flex gap-3">
            <Monitor className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <h3 className="font-semibold text-sm text-foreground">Theme Mode</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Toggle between dark-mode visual selectors and light mode.</p>
            </div>
          </div>
          <ThemeToggle />
        </div>

        {/* User Account Settings */}
        <div className="p-5 flex justify-between items-start">
          <div className="flex gap-3">
            <User className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <h3 className="font-semibold text-sm text-foreground">User Profile</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Active logged email address for multi-user isolation checks.</p>
              
              {user && (
                <div className="mt-3 bg-secondary/50 border rounded-lg px-3 py-2 text-xs font-semibold text-foreground w-fit select-all">
                  {user.email}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Security Parameters */}
        <div className="p-5 flex justify-between items-start">
          <div className="flex gap-3">
            <Shield className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <h3 className="font-semibold text-sm text-foreground">Security & API Keys</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Session credentials are secured with server-only key validations. Local tokens persist in secure headers.
              </p>
              <div className="mt-3 flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs px-2.5 py-1 w-fit rounded-lg font-medium select-none">
                JWT Guard Enabled
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
