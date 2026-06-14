import { useState, useEffect, useCallback, useRef } from 'react';
import { riskApi } from '../services/api';
import type { SensorData } from '../types';

interface SensorState {
  accelerometer: { x: number; y: number; z: number };
  gyroscope: { x: number; y: number; z: number };
  gps: { latitude: number; longitude: number; accuracy: number; altitude: number } | null;
  speed: number;
  heading: number;
  isCollecting: boolean;
  error: string | null;
}

export const useSensorData = () => {
  const [sensorState, setSensorState] = useState<SensorState>({
    accelerometer: { x: 0, y: 0, z: 0 },
    gyroscope: { x: 0, y: 0, z: 0 },
    gps: null,
    speed: 0,
    heading: 0,
    isCollecting: false,
    error: null,
  });
  const intervalRef = useRef<number | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const handleDeviceMotion = useCallback((event: DeviceMotionEvent) => {
    const acc = event.accelerationIncludingGravity;
    const rot = event.rotationRate;
    if (acc) {
      setSensorState((prev) => ({
        ...prev,
        accelerometer: { x: acc.x || 0, y: acc.y || 0, z: acc.z || 0 },
      }));
    }
    if (rot) {
      setSensorState((prev) => ({
        ...prev,
        gyroscope: { x: rot.alpha || 0, y: rot.beta || 0, z: rot.gamma || 0 },
      }));
    }
  }, []);

  const handleGeolocation = useCallback((position: GeolocationPosition) => {
    const { latitude, longitude, accuracy, altitude, speed, heading } = position.coords;
    setSensorState((prev) => ({
      ...prev,
      gps: { latitude, longitude, accuracy: accuracy || 0, altitude: altitude || 0 },
      speed: speed ? speed * 3.6 : prev.speed,
      heading: heading || prev.heading,
    }));
  }, []);

  const handleGeolocationError = useCallback((error: GeolocationPositionError) => {
    setSensorState((prev) => ({
      ...prev,
      error: `GPS Error: ${error.message}`,
    }));
  }, []);

  const sendSensorData = useCallback(async (state: SensorState) => {
    if (!state.gps) return;
    try {
      const data: SensorData = {
        id: crypto.randomUUID(),
        userId: '',
        timestamp: new Date().toISOString(),
        latitude: state.gps.latitude,
        longitude: state.gps.longitude,
        speed: state.speed,
        acceleration: state.accelerometer,
        gyroscope: state.gyroscope,
        heading: state.heading,
        altitude: state.gps.altitude,
        accuracy: state.gps.accuracy,
      };
      await riskApi.submitSensorData(data);
    } catch (error) {
      console.error('Failed to send sensor data:', error);
    }
  }, []);

  const startCollecting = useCallback(() => {
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      DeviceMotionEvent.requestPermission()
        .then((permission) => {
          if (permission === 'granted') {
            window.addEventListener('devicemotion', handleDeviceMotion, { passive: true });
          }
        })
        .catch(console.error);
    } else if (typeof DeviceMotionEvent !== 'undefined') {
      window.addEventListener('devicemotion', handleDeviceMotion, { passive: true });
    }

    if (navigator.geolocation) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        handleGeolocation,
        handleGeolocationError,
        { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
      );
    }

    intervalRef.current = window.setInterval(() => {
      setSensorState((prev) => {
        sendSensorData(prev);
        return prev;
      });
    }, 2000);

    setSensorState((prev) => ({ ...prev, isCollecting: true, error: null }));
  }, [handleDeviceMotion, handleGeolocation, handleGeolocationError, sendSensorData]);

  const stopCollecting = useCallback(() => {
    window.removeEventListener('devicemotion', handleDeviceMotion);
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setSensorState((prev) => ({ ...prev, isCollecting: false }));
  }, [handleDeviceMotion]);

  useEffect(() => {
    return () => {
      stopCollecting();
    };
  }, [stopCollecting]);

  return { ...sensorState, startCollecting, stopCollecting };
};
