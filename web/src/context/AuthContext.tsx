import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../services/api';
import { signalRManager } from '../services/signalr';
import type { User, AuthTokens, LoginRequest, RegisterRequest } from '../types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  const saveTokens = useCallback((tokens: AuthTokens) => {
    localStorage.setItem('accessToken', tokens.accessToken);
    localStorage.setItem('refreshToken', tokens.refreshToken);
    localStorage.setItem('tokenExpiresAt', tokens.expiresAt);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const profile = await authApi.getProfile();
      setUser(profile);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        const expiresAt = localStorage.getItem('tokenExpiresAt');
        if (expiresAt && new Date(expiresAt) > new Date()) {
          try {
            await refreshUser();
            await signalRManager.start();
          } catch {
            localStorage.clear();
          }
        } else {
          localStorage.clear();
        }
      }
      setIsLoading(false);
    };
    initAuth();
  }, [refreshUser]);

  const login = useCallback(async (credentials: LoginRequest) => {
    const tokens = await authApi.login(credentials);
    saveTokens(tokens);
    const profile = await authApi.getProfile();
    setUser(profile);
    await signalRManager.start();
    toast.success('Welcome back!');
    navigate('/dashboard');
  }, [saveTokens, navigate]);

  const register = useCallback(async (data: RegisterRequest) => {
    const tokens = await authApi.register(data);
    saveTokens(tokens);
    const profile = await authApi.getProfile();
    setUser(profile);
    await signalRManager.start();
    toast.success('Account created successfully!');
    navigate('/dashboard');
  }, [saveTokens, navigate]);

  const logout = useCallback(async () => {
    await signalRManager.stop();
    localStorage.clear();
    setUser(null);
    navigate('/login');
    toast.success('Logged out successfully');
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
