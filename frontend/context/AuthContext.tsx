'use client';

import { createContext, useContext, ReactNode, useCallback } from 'react';

interface AuthContextType {
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

// ponytail: personal single-user app, no login. authFetch is just fetch with JSON headers.
export function AuthProvider({ children }: { children: ReactNode }) {
  const authFetch = useCallback(async (url: string, options: RequestInit = {}) => {
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
  }, []);

  return (
    <AuthContext.Provider value={{ authFetch }}>
      {children}
    </AuthContext.Provider>
  );
}
