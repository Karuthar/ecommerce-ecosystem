'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { gql, getToken, setToken, clearToken } from './api';
import { AuthPayload, User } from './types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, username: string, password: string, role?: string) => Promise<User>;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const LOGIN_MUTATION = `
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      access_token
      user { id email username role isKYCVerified }
    }
  }
`;

const REGISTER_MUTATION = `
  mutation Register($email: String!, $username: String!, $password: String!, $role: String) {
    register(email: $email, username: $username, password: $password, role: $role) {
      access_token
      user { id email username role isKYCVerified }
    }
  }
`;

const ME_QUERY = `
  query Me {
    me { id email username firstName lastName role isKYCVerified }
  }
`;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await gql<{ me: User }>(ME_QUERY);
      setUser(data.me);
    } catch {
      clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email: string, password: string) => {
    const data = await gql<{ login: AuthPayload }>(
      LOGIN_MUTATION,
      { email, password },
      null,
    );
    setToken(data.login.access_token);
    setUser(data.login.user);
    return data.login.user;
  };

  const register = async (email: string, username: string, password: string, role?: string) => {
    const data = await gql<{ register: AuthPayload }>(
      REGISTER_MUTATION,
      { email, username, password, role },
      null,
    );
    setToken(data.register.access_token);
    setUser(data.register.user);
    return data.register.user;
  };

  const logout = () => {
    clearToken();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}