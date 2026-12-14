import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, logOutFirebase, signInWithGoogle } from '../lib/firebase.ts';
import { api, getSessionToken, setSessionToken, type UserProfile } from '../services/api.ts';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  loginWithEmail: (email: string, password: string) => Promise<UserProfile>;
  registerWithEmail: (payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    role: 'renter' | 'owner';
  }) => Promise<UserProfile>;
  loginWithGoogle: (role?: 'renter' | 'owner') => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.auth.me();
      setUser(res.user);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser && !getSessionToken()) {
        try {
          const res = await api.auth.me();
          setUser(res.user);
        } catch {
          setUser(null);
        }
      } else if (!fbUser && !getSessionToken()) {
        setUser(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const loginWithEmail = async (email: string, password: string) => {
    if (auth.currentUser) {
      await logOutFirebase();
    }
    const res = await api.auth.login({ email, password });
    setSessionToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const registerWithEmail = async (payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    role: 'renter' | 'owner';
  }) => {
    if (auth.currentUser) {
      await logOutFirebase();
    }
    const res = await api.auth.register(payload);
    setSessionToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const loginWithGoogle = async (role?: 'renter' | 'owner') => {
    setSessionToken(null);
    await signInWithGoogle();
    const res = await api.auth.syncFirebase(role ? { role } : undefined);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    setSessionToken(null);
    if (auth.currentUser) {
      await logOutFirebase();
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
