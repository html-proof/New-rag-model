import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from './store/authStore.js';

// Pages
import Home from './pages/Home.tsx';
import Chat from './pages/Chat.tsx';
import Documents from './pages/Documents.tsx';
import Settings from './pages/Settings.tsx';
import Login from './pages/Login.tsx';
import Signup from './pages/Signup.tsx';

// Layout components
import Sidebar from './components/Sidebar.tsx';
import Navbar from './components/Navbar.tsx';
import { cn } from './utils/tailwind.js';

/**
 * Route protection layout for authenticated pages.
 */
function ProtectedLayout() {
  const { isAuthenticated, initialize } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    initialize();
  }, [initialize]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background">
      {/* Sidebar for Desktop */}
      <Sidebar className="hidden md:flex" />

      {/* Sidebar Drawer for Mobile */}
      {mobileMenuOpen && (
        <>
          <div 
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-30 md:hidden"
          />
          <Sidebar className="fixed left-0 top-0 bottom-0 w-64 z-40 md:hidden animate-slide-in" />
        </>
      )}

      {/* Main viewport */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar onMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)} />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/**
 * Route protector for guest-only pages (Login, Signup).
 */
function GuestLayout() {
  const { isAuthenticated } = useAuthStore();

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default function App() {
  const { initialize } = useAuthStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Protected Dashboard/Chat Space */}
        <Route element={<ProtectedLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/documents" element={<Documents />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        {/* Guest Authentication Space */}
        <Route element={<GuestLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
        </Route>

        {/* Catch-all redirection */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
