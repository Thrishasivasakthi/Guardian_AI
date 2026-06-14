import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from '../services/api';
import { signalRService } from '../services/signalr';
import { User, AuthState, LoginPayload, RegisterPayload } from '../types';

interface AuthContextType extends AuthState {
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  refreshUser: () => Promise<void>;
}

type AuthAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_AUTH'; payload: { user: User; token: string; refreshToken: string } }
  | { type: 'CLEAR_AUTH' }
  | { type: 'UPDATE_USER'; payload: User };

const initialState: AuthState = {
  user: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,
};

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_AUTH':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        refreshToken: action.payload.refreshToken,
        isAuthenticated: true,
        isLoading: false,
      };
    case 'CLEAR_AUTH':
      return {
        ...state,
        user: null,
        token: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
      };
    case 'UPDATE_USER':
      return { ...state, user: action.payload };
    default:
      return state;
  }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    try {
      const [token, refreshToken, userJson] = await AsyncStorage.multiGet([
        'auth_token',
        'refresh_token',
        'user',
      ]);

      if (token[1] && refreshToken[1] && userJson[1]) {
        const user = JSON.parse(userJson[1]);
        dispatch({
          type: 'SET_AUTH',
          payload: {
            user,
            token: token[1],
            refreshToken: refreshToken[1],
          },
        });
        apiService.setToken(token[1]);
        await signalRService.start();
      } else {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    } catch (error) {
      console.error('Failed to load stored auth:', error);
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const login = useCallback(async (payload: LoginPayload) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const response = await apiService.login(payload);
      if (response.success && response.data.user && response.data.token) {
        dispatch({
          type: 'SET_AUTH',
          payload: {
            user: response.data.user,
            token: response.data.token,
            refreshToken: response.data.refreshToken || '',
          },
        });
        await signalRService.start();
      } else {
        throw new Error(response.message || 'Login failed');
      }
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false });
      throw error;
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const response = await apiService.register(payload);
      if (response.success && response.data.user && response.data.token) {
        dispatch({
          type: 'SET_AUTH',
          payload: {
            user: response.data.user,
            token: response.data.token,
            refreshToken: response.data.refreshToken || '',
          },
        });
        await signalRService.start();
      } else {
        throw new Error(response.message || 'Registration failed');
      }
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false });
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    await apiService.logout();
    await signalRService.stop();
    dispatch({ type: 'CLEAR_AUTH' });
  }, []);

  const updateProfile = useCallback(
    async (data: Partial<User>) => {
      const response = await apiService.updateProfile(data);
      if (response.success && response.data) {
        dispatch({ type: 'UPDATE_USER', payload: response.data });
        await AsyncStorage.setItem('user', JSON.stringify(response.data));
      }
    },
    []
  );

  const refreshUser = useCallback(async () => {
    try {
      const response = await apiService.getProfile();
      if (response.success && response.data) {
        dispatch({ type: 'UPDATE_USER', payload: response.data });
        await AsyncStorage.setItem('user', JSON.stringify(response.data));
      }
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        register,
        logout,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
