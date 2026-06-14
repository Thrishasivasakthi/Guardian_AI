import { accelerometer, gyroscope, setUpdateIntervalForType, SensorTypes } from 'react-native-sensors';
import Geolocation from '@react-native-community/geolocation';
import { Subscription } from 'rxjs';
import {
  AccelerometerData,
  GyroscopeData,
  LocationData,
  SensorData,
} from '../types';

type SensorCallback = (data: SensorData) => void;
type LocationCallback = (location: LocationData) => void;

const GRAVITY = 9.81;
const UPDATE_INTERVAL_MS = 100;

class SensorService {
  private accelSubscription: Subscription | null = null;
  private gyroSubscription: Subscription | null = null;
  private watchId: number | null = null;
  private latestAccel: AccelerometerData = { x: 0, y: 0, z: 0, magnitude: 0 };
  private latestGyro: GyroscopeData = { x: 0, y: 0, z: 0 };
  private latestLocation: LocationData | null = null;
  private sensorCallbacks: Set<SensorCallback> = new Set();
  private locationCallbacks: Set<LocationCallback> = new Set();
  private isActive = false;
  private locationWatchId: number | null = null;

  async startSensorUpdates(): Promise<void> {
    if (this.isActive) return;
    this.isActive = true;

    setUpdateIntervalForType(SensorTypes.accelerometer, UPDATE_INTERVAL_MS);
    setUpdateIntervalForType(SensorTypes.gyroscope, UPDATE_INTERVAL_MS);

    this.accelSubscription = accelerometer.subscribe(
      ({ x, y, z }) => {
        const magnitude = Math.sqrt(x * x + y * y + z * z) * GRAVITY;
        this.latestAccel = {
          x: x * GRAVITY,
          y: y * GRAVITY,
          z: z * GRAVITY,
          magnitude,
        };
        this.emitSensorData();
      },
      (error) => {
        console.error('Accelerometer error:', error);
      }
    );

    this.gyroSubscription = gyroscope.subscribe(
      ({ x, y, z }) => {
        this.latestGyro = { x, y, z };
      },
      (error) => {
        console.error('Gyroscope error:', error);
      }
    );
  }

  startLocationTracking(highAccuracy: boolean = true): void {
    const watchOptions: PositionOptions = {
      enableHighAccuracy: highAccuracy,
      distanceFilter: 5,
      interval: 2000,
      fastestInterval: 1000,
    };

    this.locationWatchId = Geolocation.watchPosition(
      (position) => {
        this.latestLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          altitude: position.coords.altitude,
          accuracy: position.coords.accuracy,
          speed: position.coords.speed,
          heading: position.coords.heading,
          timestamp: position.timestamp,
        };
        this.locationCallbacks.forEach((callback) => {
          try {
            callback(this.latestLocation!);
          } catch (error) {
            console.error('Location callback error:', error);
          }
        });
      },
      (error) => {
        console.error('Geolocation error:', error);
      },
      watchOptions
    );
  }

  stopLocationTracking(): void {
    if (this.locationWatchId !== null) {
      Geolocation.clearWatch(this.locationWatchId);
      this.locationWatchId = null;
    }
  }

  private emitSensorData(): void {
    const sensorData: SensorData = {
      accelerometer: { ...this.latestAccel },
      gyroscope: { ...this.latestGyro },
      location: this.latestLocation || {
        latitude: 0,
        longitude: 0,
        altitude: null,
        accuracy: 0,
        speed: null,
        heading: null,
        timestamp: Date.now(),
      },
      timestamp: Date.now(),
    };

    this.sensorCallbacks.forEach((callback) => {
      try {
        callback(sensorData);
      } catch (error) {
        console.error('Sensor callback error:', error);
      }
    });
  }

  onSensorData(callback: SensorCallback): () => void {
    this.sensorCallbacks.add(callback);
    return () => {
      this.sensorCallbacks.delete(callback);
    };
  }

  onLocationUpdate(callback: LocationCallback): () => void {
    this.locationCallbacks.add(callback);
    return () => {
      this.locationCallbacks.delete(callback);
    };
  }

  getCurrentLocation(): Promise<LocationData> {
    return new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            altitude: position.coords.altitude,
            accuracy: position.coords.accuracy,
            speed: position.coords.speed,
            heading: position.coords.heading,
            timestamp: position.timestamp,
          });
        },
        (error) => reject(error),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
      );
    });
  }

  getLatestSensorData(): SensorData {
    return {
      accelerometer: { ...this.latestAccel },
      gyroscope: { ...this.latestGyro },
      location: this.latestLocation || {
        latitude: 0,
        longitude: 0,
        altitude: null,
        accuracy: 0,
        speed: null,
        heading: null,
        timestamp: Date.now(),
      },
      timestamp: Date.now(),
    };
  }

  getLatestLocation(): LocationData | null {
    return this.latestLocation;
  }

  getLatestSpeed(): number {
    return this.latestLocation?.speed || 0;
  }

  async stop(): Promise<void> {
    this.isActive = false;

    if (this.accelSubscription) {
      this.accelSubscription.unsubscribe();
      this.accelSubscription = null;
    }

    if (this.gyroSubscription) {
      this.gyroSubscription.unsubscribe();
      this.gyroSubscription = null;
    }

    this.stopLocationTracking();
    this.sensorCallbacks.clear();
    this.locationCallbacks.clear();
  }
}

export const sensorService = new SensorService();
export default sensorService;
