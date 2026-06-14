import { useEffect, useRef, useState, useCallback } from 'react';
import Geolocation from '@react-native-community/geolocation';
import { LocationData } from '../types';

interface UseLocationTrackingReturn {
  location: LocationData | null;
  speed: number;
  heading: number;
  accuracy: number;
  isTracking: boolean;
  error: string | null;
  startTracking: () => void;
  stopTracking: () => void;
  getCurrentLocation: () => Promise<LocationData>;
}

export function useLocationTracking(): UseLocationTrackingReturn {
  const [location, setLocation] = useState<LocationData | null>(null);
  const [speed, setSpeed] = useState(0);
  const [heading, setHeading] = useState(0);
  const [accuracy, setAccuracy] = useState(0);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const locationHistoryRef = useRef<LocationData[]>([]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        Geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const processPosition = useCallback((position: { coords: { latitude: number; longitude: number; altitude: number | null; accuracy: number; speed: number | null; heading: number | null }; timestamp: number }) => {
    const newLocation: LocationData = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      altitude: position.coords.altitude,
      accuracy: position.coords.accuracy,
      speed: position.coords.speed,
      heading: position.coords.heading,
      timestamp: position.timestamp,
    };

    setLocation(newLocation);
    setSpeed(position.coords.speed || 0);
    setHeading(position.coords.heading || 0);
    setAccuracy(position.coords.accuracy);
    setError(null);

    locationHistoryRef.current.push(newLocation);
    if (locationHistoryRef.current.length > 1000) {
      locationHistoryRef.current = locationHistoryRef.current.slice(-500);
    }
  }, []);

  const handleError = useCallback((err: { message: string }) => {
    setError(err.message);
  }, []);

  const startTracking = useCallback(() => {
    if (isTracking) return;

    const watchOptions: PositionOptions = {
      enableHighAccuracy: true,
      distanceFilter: 5,
      interval: 2000,
      fastestInterval: 1000,
    };

    watchIdRef.current = Geolocation.watchPosition(
      processPosition,
      handleError,
      watchOptions
    );

    setIsTracking(true);
    setError(null);
  }, [isTracking, processPosition, handleError]);

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      Geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsTracking(false);
  }, []);

  const getCurrentLocation = useCallback((): Promise<LocationData> => {
    return new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        (position) => {
          const loc: LocationData = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            altitude: position.coords.altitude,
            accuracy: position.coords.accuracy,
            speed: position.coords.speed,
            heading: position.coords.heading,
            timestamp: position.timestamp,
          };
          resolve(loc);
        },
        (err) => reject(err),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
      );
    });
  }, []);

  return {
    location,
    speed,
    heading,
    accuracy,
    isTracking,
    error,
    startTracking,
    stopTracking,
    getCurrentLocation,
  };
}

export default useLocationTracking;
