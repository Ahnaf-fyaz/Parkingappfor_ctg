import React from 'react';
import type { AppRoute } from './Navbar.tsx';

export const Footer: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({ onNavigate }) => {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-10 md:flex-row md:items-center md:justify-between">
        <div>
          <span className="text-base font-bold text-slate-900">ParkChattogram</span>
          <p className="mt-1 text-xs text-slate-500">
            Verified hourly & daily parking across GEC Circle, Agrabad, Khulshi, Nasirabad, Panchlaish, Muradpur & Halishahar.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
          <button type="button" onClick={() => onNavigate({ name: 'search' })} className="hover:text-slate-900 cursor-pointer">
            Browse Spaces
          </button>
          <button type="button" onClick={() => onNavigate({ name: 'search', area: 'GEC Circle' })} className="hover:text-slate-900 cursor-pointer">
            GEC Circle
          </button>
          <button type="button" onClick={() => onNavigate({ name: 'search', area: 'Agrabad' })} className="hover:text-slate-900 cursor-pointer">
            Agrabad
          </button>
          <button type="button" onClick={() => onNavigate({ name: 'auth', mode: 'login' })} className="hover:text-slate-900 cursor-pointer">
            Account Access
          </button>
        </div>
      </div>
    </footer>
  );
};
