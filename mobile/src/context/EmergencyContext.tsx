import React, { createContext, useContext, useReducer, useCallback, useRef } from 'react';
import { apiService } from '../services/api';
import { signalRService } from '../services/signalr';
import { EmergencyState } from '../types';

interface EmergencyContextType extends EmergencyState {
  triggerEmergency: (location: { latitude: number; longitude: number; speed: number }) => Promise<void>;
  cancelEmergency: () => Promise<void>;
  confirmEmergency: () => Promise<void>;
  toggleLocationSharing: () => Promise<void>;
  updateCountdown: (seconds: number) => void;
}

type EmergencyAction =
  | { type: 'SET_EMERGENCY'; payload: Partial<EmergencyState> }
  | { type: 'UPDATE_COUNTDOWN'; payload: number }
  | { type: 'CLEAR_EMERGENCY' };

const initialState: EmergencyState = {
  isActive: false,
  emergencyId: null,
  startedAt: null,
  countdown: 10,
  locationSharingEnabled: true,
  contactsNotified: false,
  aiSummary: null,
};

function emergencyReducer(state: EmergencyState, action: EmergencyAction): EmergencyState {
  switch (action.type) {
    case 'SET_EMERGENCY':
      return { ...state, ...action.payload };
    case 'UPDATE_COUNTDOWN':
      return { ...state, countdown: action.payload };
    case 'CLEAR_EMERGENCY':
      return { ...initialState, isLoading: false };
    default:
      return state;
  }
}

const EmergencyContext = createContext<EmergencyContextType | undefined>(undefined);

export function EmergencyProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(emergencyReducer, initialState);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const triggerEmergency = useCallback(
    async (location: { latitude: number; longitude: number; speed: number }) => {
      try {
        const response = await apiService.triggerEmergency({
          latitude: location.latitude,
          longitude: location.longitude,
          speed: location.speed,
          severity: 'high',
        });

        if (response.success && response.data) {
          dispatch({
            type: 'SET_EMERGENCY',
            payload: {
              isActive: true,
              emergencyId: response.data.emergencyId,
              startedAt: new Date().toISOString(),
              countdown: 10,
              locationSharingEnabled: true,
              contactsNotified: false,
            },
          });

          startCountdown(response.data.emergencyId || '');

          if (signalRService.isConnected()) {
            await signalRService.shareLocationWithEmergency(
              response.data.emergencyId || ''
            );
          }
        }
      } catch (error) {
        console.error('Failed to trigger emergency:', error);
        throw error;
      }
    },
    []
  );

  const startCountdown = useCallback((emergencyId: string) => {
    let count = 10;
    countdownTimerRef.current = setInterval(() => {
      count--;
      dispatch({ type: 'UPDATE_COUNTDOWN', payload: count });

      if (count <= 0) {
        if (countdownTimerRef.current) {
          clearInterval(countdownTimerRef.current);
        }
        confirmEmergencyHandler(emergencyId);
      }
    }, 1000);
  }, []);

  const confirmEmergencyHandler = useCallback(async (emergencyId?: string) => {
    const id = emergencyId || state.emergencyId;
    if (!id) return;

    try {
      await apiService.confirmEmergency(id);
      dispatch({
        type: 'SET_EMERGENCY',
        payload: { contactsNotified: true, countdown: 0 },
      });
    } catch (error) {
      console.error('Failed to confirm emergency:', error);
    }
  }, [state.emergencyId]);

  const cancelEmergency = useCallback(async () => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }

    if (state.emergencyId) {
      try {
        await apiService.cancelEmergency(state.emergencyId);
        if (signalRService.isConnected() && state.emergencyId) {
          await signalRService.stopLocationSharing(state.emergencyId);
        }
      } catch (error) {
        console.error('Failed to cancel emergency:', error);
      }
    }

    dispatch({ type: 'CLEAR_EMERGENCY' });
  }, [state.emergencyId]);

  const confirmEmergency = useCallback(async () => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    await confirmEmergencyHandler();
  }, [confirmEmergencyHandler]);

  const toggleLocationSharing = useCallback(async () => {
    if (!state.emergencyId) return;

    const newState = !state.locationSharingEnabled;
    dispatch({
      type: 'SET_EMERGENCY',
      payload: { locationSharingEnabled: newState },
    });

    if (signalRService.isConnected()) {
      if (newState) {
        await signalRService.shareLocationWithEmergency(state.emergencyId);
      } else {
        await signalRService.stopLocationSharing(state.emergencyId);
      }
    }
  }, [state.emergencyId, state.locationSharingEnabled]);

  const updateCountdown = useCallback((seconds: number) => {
    dispatch({ type: 'UPDATE_COUNTDOWN', payload: seconds });
  }, []);

  return (
    <EmergencyContext.Provider
      value={{
        ...state,
        triggerEmergency,
        cancelEmergency,
        confirmEmergency,
        toggleLocationSharing,
        updateCountdown,
      }}
    >
      {children}
    </EmergencyContext.Provider>
  );
}

export function useEmergency(): EmergencyContextType {
  const context = useContext(EmergencyContext);
  if (!context) {
    throw new Error('useEmergency must be used within an EmergencyProvider');
  }
  return context;
}

export default EmergencyContext;
