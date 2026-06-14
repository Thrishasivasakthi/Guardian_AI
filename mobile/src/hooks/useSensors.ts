import { useEffect, useRef, useState, useCallback } from 'react';
import { sensorService } from '../services/sensorService';
import { AccelerometerData, GyroscopeData, LocationData, SensorData } from '../types';

interface UseSensorsReturn {
  sensorData: SensorData | null;
  accelerometer: AccelerometerData | null;
  gyroscope: GyroscopeData | null;
  location: LocationData | null;
  speed: number;
  isTracking: boolean;
  startTracking: () => Promise<void>;
  stopTracking: () => Promise<void>;
}

export function useSensors(): UseSensorsReturn {
  const [sensorData, setSensorData] = useState<SensorData | null>(null);
  const [accelerometer, setAccelerometer] = useState<AccelerometerData | null>(null);
  const [gyroscope, setGyroscope] = useState<GyroscopeData | null>(null);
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

      const unsubSensor = sensorService.onSensorData((data: SensorData) => {
        setSensorData(data);
        setAccelerometer(data.accelerometer);
        setGyroscope(data.gyroscope);
        if (data.location?.speed != null) {
          setSpeed(data.location.speed);
        }
      });

      const unsubLocation = sensorService.onLocationUpdate((loc: LocationData) => {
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

  return {
    sensorData,
    accelerometer,
    gyroscope,
    location,
    speed,
    isTracking,
    startTracking,
    stopTracking,
  };
}

export default useSensors;
