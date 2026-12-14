import React from 'react';
import { useAuth } from '../context/AuthContext.tsx';

export type AppRoute =
  | { name: 'home' }
  | { name: 'search'; area?: string; q?: string; startTime?: string; endTime?: string }
  | { name: 'space'; id: number }
  | { name: 'auth'; mode?: 'login' | 'register' }
  | { name: 'dashboard' };

interface NavbarProps {
  onNavigate: (route: AppRoute) => void;
  currentRouteName: AppRoute['name'];
}

export const Navbar: React.FC<NavbarProps> = ({ onNavigate, currentRouteName }) => {
  const { user, logout } = useAuth();

  const handlePrimaryAction = async () => {
    if (!user) {
      onNavigate({ name: 'auth', mode: 'login' });
      return;
    }
    if (currentRouteName === 'dashboard') {
      await logout();
      onNavigate({ name: 'home' });
    } else {
      onNavigate({ name: 'dashboard' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'home' })}
          className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          ParkChattogram
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'search' })}
            className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentRouteName === 'search' ? 'text-slate-900 underline' : ''
            }`}
          >
            Explore Spaces
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'search', area: 'Agrabad' })}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Neighborhoods
          </button>
          <button
            type="button"
            onClick={() => {
              if (user?.role === 'owner') onNavigate({ name: 'dashboard' });
              else onNavigate({ name: 'auth', mode: 'register' });
            }}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            List a Space
          </button>
          {user && (
            <button
              type="button"
              onClick={() => onNavigate({ name: 'dashboard' })}
              className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentRouteName === 'dashboard' ? 'text-slate-900 underline' : ''
              }`}
            >
              Dashboard
            </button>
          )}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="rounded-lg bg-blue-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {!user
              ? 'Sign In'
              : currentRouteName === 'dashboard'
                ? 'Sign Out'
                : `${user.role === 'admin' ? 'Admin' : user.role === 'owner' ? 'Owner' : 'Renter'} Console`}
          </button>
        </div>
      </div>
    </header>
  );
};
