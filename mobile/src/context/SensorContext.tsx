import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { sensorService } from '../services/sensorService';
import { SensorData, LocationData, RiskScore } from '../types';

interface SensorContextType {
  sensorData: SensorData | null;
  location: LocationData | null;
  speed: number;
  isTracking: boolean;
  startTracking: () => Promise<void>;
  stopTracking: () => Promise<void>;
  getCurrentLocation: () => Promise<LocationData>;
}

const SensorContext = createContext<SensorContextType | undefined>(undefined);

export function SensorProvider({ children }: { children: React.ReactNode }) {
  const [sensorData, setSensorData] = useState<SensorData | null>(null);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [speed, setSpeed] = useState(0);
  const [isTracking, setIsTracking] = useState(false);
  const unsubscribersRef = useRef<(() => void)[]>([]);

  useEffect(() => {
    return () => {
      unsubscribersRef.current.forEach((unsub) => unsub());
      unsubscribersRef.current = [];
    };
  }, []);

  const startTracking = useCallback(async () => {
    if (isTracking) return;

    try {
      await sensorService.startSensorUpdates();
      sensorService.startLocationTracking(true);

      const unsubSensor = sensorService.onSensorData((data) => {
        setSensorData(data);
        if (data.location?.speed != null) {
          setSpeed(data.location.speed);
        }
      });

      const unsubLocation = sensorService.onLocationUpdate((loc) => {
        setLocation(loc);
        if (loc.speed != null) {
          setSpeed(loc.speed);
        }
      });

      unsubscribersRef.current.push(unsubSensor, unsubLocation);
      setIsTracking(true);
    } catch (error) {
      console.error('Failed to start sensor tracking:', error);
    }
  }, [isTracking]);

  const stopTracking = useCallback(async () => {
    unsubscribersRef.current.forEach((unsub) => unsub());
    unsubscribersRef.current = [];
    await sensorService.stop();
    setIsTracking(false);
  }, []);

  const getCurrentLocation = useCallback(async (): Promise<LocationData> => {
    return sensorService.getCurrentLocation();
  }, []);

  return (
    <SensorContext.Provider
      value={{
        sensorData,
        location,
        speed,
        isTracking,
        startTracking,
        stopTracking,
        getCurrentLocation,
      }}
    >
      {children}
    </SensorContext.Provider>
  );
}

export function useSensorContext(): SensorContextType {
  const context = useContext(SensorContext);
  if (!context) {
    throw new Error('useSensorContext must be used within a SensorProvider');
  }
  return context;
}

export default SensorContext;
