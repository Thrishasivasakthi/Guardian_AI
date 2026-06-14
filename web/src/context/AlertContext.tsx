import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { signalRManager } from '../services/signalr';
import type { EmergencyAlert } from '../types';

interface AlertContextType {
  alerts: EmergencyAlert[];
  unacknowledgedCount: number;
  addAlert: (alert: EmergencyAlert) => void;
  acknowledgeAlert: (id: string) => void;
  clearAlerts: () => void;
  latestAlert: EmergencyAlert | null;
  isConnected: boolean;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export const AlertProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [latestAlert, setLatestAlert] = useState<EmergencyAlert | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const unsubAlert = signalRManager.on('emergencyAlert', (alert: EmergencyAlert) => {
      setLatestAlert(alert);
      setAlerts((prev) => [alert, ...prev].slice(0, 100));
    });

    const unsubState = signalRManager.on('connectionStateChanged', (state) => {
      setIsConnected(state === 0);
    });

    return () => {
      unsubAlert();
      unsubState();
    };
  }, []);

  const addAlert = useCallback((alert: EmergencyAlert) => {
    setLatestAlert(alert);
    setAlerts((prev) => [alert, ...prev].slice(0, 100));
  }, []);

  const acknowledgeAlert = useCallback((id: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a))
    );
  }, []);

  const clearAlerts = useCallback(() => {
    setAlerts((prev) => prev.map((a) => ({ ...a, acknowledged: true })));
  }, []);

  const unacknowledgedCount = alerts.filter((a) => !a.acknowledged).length;

  return (
    <AlertContext.Provider value={{ alerts, unacknowledgedCount, addAlert, acknowledgeAlert, clearAlerts, latestAlert, isConnected }}>
      {children}
    </AlertContext.Provider>
  );
};

export const useAlerts = (): AlertContextType => {
  const context = useContext(AlertContext);
  if (!context) throw new Error('useAlerts must be used within AlertProvider');
  return context;
};
