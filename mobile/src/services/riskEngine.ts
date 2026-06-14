import { SensorData, RiskScore, LocationData } from '../types';

interface DrivingSession {
  startTime: number;
  totalDistance: number;
  maxSpeed: number;
  speedReadings: number[];
  accelerationEvents: number;
  hardBrakingEvents: number;
  corneringEvents: number;
  phoneUsageEvents: number;
  lastPhoneCheck: number;
}

const MAX_SPEED_FACTOR = 200;
const SPEED_LIMIT_KMH = 120;
const FATIGUE_THRESHOLD_MINUTES = 120;
const PHONE_CHECK_INTERVAL = 30000;
const ACCELERATION_THRESHOLD = 3.0;
const BRAKING_THRESHOLD = -3.0;
const CORNERING_THRESHOLD = 2.0;

class RiskEngine {
  private session: DrivingSession = this.createEmptySession();
  private currentSpeed = 0;
  private previousSpeed = 0;
  private lastUpdateTime = 0;
  private screenActive = false;
  private previousAccelMagnitude = 0;

  private createEmptySession(): DrivingSession {
    return {
      startTime: Date.now(),
      totalDistance: 0,
      maxSpeed: 0,
      speedReadings: [],
      accelerationEvents: 0,
      hardBrakingEvents: 0,
      corneringEvents: 0,
      phoneUsageEvents: 0,
      lastPhoneCheck: Date.now(),
    };
  }

  startSession(): void {
    this.session = this.createEmptySession();
  }

  endSession(): DrivingSession {
    return { ...this.session };
  }

  setScreenActive(active: boolean): void {
    if (active && !this.screenActive) {
      this.session.lastPhoneCheck = Date.now();
    }
    this.screenActive = active;
  }

  calculateRiskScore(data: SensorData): RiskScore {
    const now = Date.now();
    const dt = this.lastUpdateTime > 0 ? (now - this.lastUpdateTime) / 1000 : 0;
    this.lastUpdateTime = now;

    const speed = data.location?.speed || 0;
    this.previousSpeed = this.currentSpeed;
    this.currentSpeed = speed;

    if (dt > 0 && dt < 5) {
      this.session.totalDistance += speed * dt;
    }

    const speedKmh = speed * 3.6;
    this.session.speedReadings.push(speedKmh);
    if (this.session.speedReadings.length > 300) {
      this.session.speedReadings.shift();
    }
    if (speedKmh > this.session.maxSpeed) {
      this.session.maxSpeed = speedKmh;
    }

    const speedRisk = this.calculateSpeedRisk(speedKmh);
    const accelerationRisk = this.calculateAccelerationRisk(data);
    const corneringRisk = this.calculateCorneringRisk(data);
    const timeOfDayRisk = this.calculateTimeOfDayRisk();
    const fatigueRisk = this.calculateFatigueRisk();
    const phoneUsageRisk = this.calculatePhoneUsageRisk();

    const overall = Math.round(
      speedRisk * 0.25 +
        accelerationRisk * 0.2 +
        corneringRisk * 0.15 +
        timeOfDayRisk * 0.1 +
        fatigueRisk * 0.15 +
        phoneUsageRisk * 0.15
    );

    return {
      overall: Math.min(Math.max(overall, 0), 100),
      speed: Math.round(speedRisk),
      acceleration: Math.round(accelerationRisk),
      cornering: Math.round(corneringRisk),
      timeOfDay: Math.round(timeOfDayRisk),
      fatigue: Math.round(fatigueRisk),
      phoneUsage: Math.round(phoneUsageRisk),
      timestamp: now,
    };
  }

  private calculateSpeedRisk(speedKmh: number): number {
    if (speedKmh <= 0) return 0;

    const ratio = speedKmh / SPEED_LIMIT_KMH;

    if (ratio <= 0.5) return 5;
    if (ratio <= 0.7) return 10;
    if (ratio <= 0.85) return 25;
    if (ratio <= 1.0) return 45;
    if (ratio <= 1.15) return 65;
    if (ratio <= 1.3) return 80;
    return 95;
  }

  private calculateAccelerationRisk(data: SensorData): number {
    const accel = data.accelerometer;
    const currentMagnitude = accel.magnitude;
    const accelDelta = currentMagnitude - this.previousAccelMagnitude;
    this.previousAccelMagnitude = currentMagnitude;

    if (accelDelta > ACCELERATION_THRESHOLD * 9.81) {
      this.session.accelerationEvents++;
    }

    if (accel.y < BRAKING_THRESHOLD * 9.81) {
      this.session.hardBrakingEvents++;
    }

    const totalEvents = this.session.accelerationEvents + this.session.hardBrakingEvents;
    const sessionDuration = (Date.now() - this.session.startTime) / 60000;
    const eventsPerMinute = sessionDuration > 0 ? totalEvents / sessionDuration : 0;

    if (eventsPerMinute > 3) return 85;
    if (eventsPerMinute > 2) return 65;
    if (eventsPerMinute > 1) return 45;
    if (eventsPerMinute > 0.5) return 25;
    return 10;
  }

  private calculateCorneringRisk(data: SensorData): number {
    const gyro = data.gyroscope;
    const yawRate = Math.abs(gyro.z);

    if (yawRate > CORNERING_THRESHOLD * 2) {
      this.session.corneringEvents++;
    }

    const sessionDuration = (Date.now() - this.session.startTime) / 60000;
    const corneringRate =
      sessionDuration > 0 ? this.session.corneringEvents / sessionDuration : 0;

    if (corneringRate > 2) return 80;
    if (corneringRate > 1) return 55;
    if (corneringRate > 0.5) return 35;
    return 10;
  }

  private calculateTimeOfDayRisk(): number {
    const hour = new Date().getHours();

    if (hour >= 2 && hour <= 5) return 70;
    if (hour >= 22 || hour <= 1) return 60;
    if (hour >= 6 && hour <= 8) return 40;
    if (hour >= 17 && hour <= 19) return 45;
    if (hour >= 12 && hour <= 14) return 25;
    return 20;
  }

  private calculateFatigueRisk(): number {
    const drivingMinutes = (Date.now() - this.session.startTime) / 60000;

    if (drivingMinutes > FATIGUE_THRESHOLD_MINUTES * 2) return 90;
    if (drivingMinutes > FATIGUE_THRESHOLD_MINUTES * 1.5) return 70;
    if (drivingMinutes > FATIGUE_THRESHOLD_MINUTES) return 50;
    if (drivingMinutes > 60) return 30;
    if (drivingMinutes > 30) return 15;
    return 5;
  }

  private calculatePhoneUsageRisk(): number {
    if (!this.screenActive) return 5;

    const timeSinceLastCheck = (Date.now() - this.session.lastPhoneCheck) / 1000;

    if (this.currentSpeed > 5) {
      if (timeSinceLastCheck > 30) {
        this.session.phoneUsageEvents++;
        this.session.lastPhoneCheck = Date.now();
      }
      return 75;
    }

    return 15;
  }

  getFatigueDrivingMinutes(): number {
    return (Date.now() - this.session.startTime) / 60000;
  }

  getSessionStats(): {
    distance: number;
    maxSpeed: number;
    duration: number;
    accelerationEvents: number;
    hardBrakingEvents: number;
    corneringEvents: number;
  } {
    return {
      distance: this.session.totalDistance,
      maxSpeed: this.session.maxSpeed,
      duration: (Date.now() - this.session.startTime) / 60000,
      accelerationEvents: this.session.accelerationEvents,
      hardBrakingEvents: this.session.hardBrakingEvents,
      corneringEvents: this.session.corneringEvents,
    };
  }

  reset(): void {
    this.session = this.createEmptySession();
    this.currentSpeed = 0;
    this.previousSpeed = 0;
    this.lastUpdateTime = 0;
    this.previousAccelMagnitude = 0;
  }
}

export const riskEngine = new RiskEngine();
export default riskEngine;
