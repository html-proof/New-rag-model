import React, { useState, FormEvent, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Database, Lock, Mail, AlertCircle, Loader2 } from 'lucide-react';
import { useAuthStore } from '../store/authStore.js';

export default function Signup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  
  const { signup, error, clearError, isLoading, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  // Clear errors on mount
  useEffect(() => {
    clearError();
  }, [clearError]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!email || !password) return;

    if (password.length < 6) {
      setValidationError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setValidationError('Passwords do not match.');
      return;
    }

    const success = await signup(email, password);
    if (success) {
      navigate('/');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/20 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 bg-card border rounded-2xl p-6 md:p-8 shadow-lg">
        {/* Header */}
        <div className="flex flex-col items-center justify-center text-center">
          <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 mb-3 animate-pulse-slow">
            <Database className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Create account</h2>
          <p className="text-sm text-muted-foreground mt-1.5">
            Sign up to build your grounded RAG workspace
          </p>
        </div>

        {/* Local/Server Error Banners */}
        {(validationError || error) && (
          <div className="flex items-center gap-2 text-xs bg-destructive/10 border border-destructive/20 text-destructive p-3 rounded-lg">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{validationError || error}</span>
          </div>
        )}

        {/* Signup Form */}
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider" htmlFor="email">
              Email Address
            </label>
            <div className="flex items-center gap-2 border bg-muted/20 rounded-xl px-3 py-2 w-full focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 transition-all">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="bg-transparent border-0 outline-none text-sm w-full text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider" htmlFor="password">
              Password
            </label>
            <div className="flex items-center gap-2 border bg-muted/20 rounded-xl px-3 py-2 w-full focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 transition-all">
              <Lock className="h-4 w-4 text-muted-foreground" />
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="bg-transparent border-0 outline-none text-sm w-full text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider" htmlFor="confirmPassword">
              Confirm Password
            </label>
            <div className="flex items-center gap-2 border bg-muted/20 rounded-xl px-3 py-2 w-full focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 transition-all">
              <Lock className="h-4 w-4 text-muted-foreground" />
              <input
                id="confirmPassword"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                className="bg-transparent border-0 outline-none text-sm w-full text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </div>

          {/* Submit Trigger */}
          <button
            type="submit"
            disabled={isLoading}
            className="flex items-center justify-center gap-2 w-full bg-primary hover:bg-primary/95 text-primary-foreground font-semibold px-4 py-2.5 rounded-xl shadow-md transition-colors disabled:bg-muted disabled:text-muted-foreground text-sm"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Registering...
              </>
            ) : (
              'Create account'
            )}
          </button>
        </form>

        {/* Footer Navigation */}
        <p className="text-center text-xs text-muted-foreground">
          Already have an account?{' '}
          <Link to="/login" className="text-primary hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
