import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { Navbar, type AppRoute } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { SearchPage } from './pages/SearchPage.tsx';
import { SpaceDetailPage } from './pages/SpaceDetailPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { RenterDashboard } from './pages/RenterDashboard.tsx';
import { OwnerDashboard } from './pages/OwnerDashboard.tsx';
import { AdminDashboard } from './pages/AdminDashboard.tsx';

function AppRouter() {
  const { user, loading } = useAuth();
  const [route, setRoute] = useState<AppRoute>({ name: 'home' });

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (route.name === 'dashboard') {
    if (loading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-600">
          Loading workspace...
        </div>
      );
    }
    if (!user) {
      return (
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar onNavigate={navigate} currentRouteName="auth" />
          <main className="flex-1">
            <AuthPage initialMode="login" onNavigate={navigate} />
          </main>
          <Footer onNavigate={navigate} />
        </div>
      );
    }
    if (user.role === 'admin') {
      return <AdminDashboard onNavigate={navigate} />;
    }
    if (user.role === 'owner') {
      return <OwnerDashboard onNavigate={navigate} />;
    }
    return <RenterDashboard onNavigate={navigate} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar onNavigate={navigate} currentRouteName={route.name} />
      <main className="flex-1">
        {route.name === 'home' && <HomePage onNavigate={navigate} />}
        {route.name === 'search' && (
          <SearchPage
            initialArea={route.area}
            initialQuery={route.q}
            onNavigate={navigate}
          />
        )}
        {route.name === 'space' && <SpaceDetailPage spaceId={route.id} onNavigate={navigate} />}
        {route.name === 'auth' && <AuthPage initialMode={route.mode} onNavigate={navigate} />}
      </main>
      <Footer onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
