import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../types';
import { api } from './api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password?: string) => Promise<User>;
  register: (email: string, password: string, handle: string) => Promise<User>;
  sendOtp: (email: string, handle?: string, type?: 'login' | 'register') => Promise<{ status: string; email: string; message: string; sandbox_otp?: string; notice?: string }>;
  verifyOtp: (email: string, otp: string) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const u = await api.getMe();
      setUser(u);
      return u;
    } catch (_) {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password?: string) => {
    const res = await api.login(email, password);
    if (res.access_token) {
      localStorage.setItem('unmapped_token', res.access_token);
    }
    setUser(res.user);
    return res.user;
  };

  const sendOtp = async (email: string, handle?: string, type?: 'login' | 'register') => {
    return await api.sendOtp(email, handle, type);
  };

  const verifyOtp = async (email: string, otp: string) => {
    const res = await api.verifyOtp(email, otp);
    if (res.access_token) {
      localStorage.setItem('unmapped_token', res.access_token);
    }
    setUser(res.user);
    return res.user;
  };

  const register = async (email: string, password: string, handle: string) => {
    const res = await api.register(email, password, handle);
    if (res.access_token) {
      localStorage.setItem('unmapped_token', res.access_token);
    }
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    localStorage.removeItem('unmapped_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, sendOtp, verifyOtp, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
