'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { StudentProfile } from '@/types';
import { api, setApiTokenGetter } from '@/lib/api';
import {
  ALLOW_DEV_AUTH,
  getCurrentCognitoSession,
  isCognitoConfigured,
  signInWithCognito,
  signOutCognito,
} from '@/lib/cognito';

interface AuthContextValue {
  token: string | null;
  email: string | null;
  profile: StudentProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  loginWithCognito: (email: string, password: string) => Promise<void>;
  loginDemo: (email: string) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  token: null,
  email: null,
  profile: null,
  loading: true,
  isAuthenticated: false,
  loginWithCognito: async () => {},
  loginDemo: async () => {},
  logout: () => {},
  refreshProfile: async () => {},
});

const DEV_TOKEN_KEY = 'timlomba_dev_token';
const DEV_EMAIL_KEY = 'timlomba_dev_email';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const tokenRef = useRef<string | null>(null);
  tokenRef.current = token;

  useEffect(() => {
    setApiTokenGetter(() => tokenRef.current);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!tokenRef.current) {
      setProfile(null);
      return;
    }
    try {
      const res = await api.getMyProfile();
      setProfile(res.data);
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function initAuth() {
      try {
        if (isCognitoConfigured) {
          const session = await getCurrentCognitoSession();
          if (session && active) {
            tokenRef.current = session.idToken;
            setToken(session.idToken);
            setEmail(session.email);
            await refreshProfile();
            setLoading(false);
            return;
          }
        }

        if (ALLOW_DEV_AUTH) {
          const savedToken = localStorage.getItem(DEV_TOKEN_KEY);
          const savedEmail = localStorage.getItem(DEV_EMAIL_KEY);
          if (savedToken && savedEmail && active) {
            tokenRef.current = savedToken;
            setToken(savedToken);
            setEmail(savedEmail);
            await refreshProfile();
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    initAuth();
    return () => {
      active = false;
    };
  }, [refreshProfile]);

  const loginWithCognito = async (userEmail: string, password: string) => {
    const res = await signInWithCognito(userEmail, password);
    tokenRef.current = res.idToken;
    setToken(res.idToken);
    setEmail(res.email);
    await refreshProfile();
  };

  const loginDemo = async (demoEmail: string) => {
    const normalized = demoEmail.trim().toLowerCase();
    const devToken = `dev:${normalized}`;
    localStorage.setItem(DEV_TOKEN_KEY, devToken);
    localStorage.setItem(DEV_EMAIL_KEY, normalized);
    tokenRef.current = devToken;
    setToken(devToken);
    setEmail(normalized);
    await refreshProfile();
  };

  const logout = () => {
    signOutCognito();
    localStorage.removeItem(DEV_TOKEN_KEY);
    localStorage.removeItem(DEV_EMAIL_KEY);
    tokenRef.current = null;
    setToken(null);
    setEmail(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        email,
        profile,
        loading,
        isAuthenticated: Boolean(token),
        loginWithCognito,
        loginDemo,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
