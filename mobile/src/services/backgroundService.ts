import BackgroundTimer from 'react-native-background-timer';
import { sensorService } from './sensorService';
import { crashDetector } from './crashDetector';
import { riskEngine } from './riskEngine';
import { apiService } from './api';
import { signalRService } from './signalr';
import { SensorData, RiskScore, CrashSeverity } from '../types';

type BackgroundCallback = (event: string, data: unknown) => void;

const SENSOR_UPDATE_INTERVAL = 200;
const API_UPLOAD_INTERVAL = 10000;
const RISK_CALC_INTERVAL = 1000;

class BackgroundService {
  private isRunning = false;
  private sensorTimerId: ReturnType<typeof setInterval> | null = null;
  private uploadTimerId: ReturnType<typeof setInterval> | null = null;
  private riskTimerId: ReturnType<typeof setInterval> | null = null;
  private callbacks: Set<BackgroundCallback> = new Set();
  private latestRiskScore: RiskScore | null = null;
  private latestSensorData: SensorData | null = null;
  private sensitivity: 'low' | 'medium' | 'high' = 'medium';

  setSensitivity(level: 'low' | 'medium' | 'high'): void {
    this.sensitivity = level;
    crashDetector.setSensitivity(level);
  }

  onEvent(callback: BackgroundCallback): () => void {
    this.callbacks.add(callback);
    return () => {
      this.callbacks.delete(callback);
    };
  }

  private emit(event: string, data: unknown): void {
    this.callbacks.forEach((cb) => {
      try {
        cb(event, data);
      } catch (error) {
        console.error('Background callback error:', error);
      }
    });
  }

  async start(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;

    await sensorService.startSensorUpdates();
    sensorService.startLocationTracking(true);

    crashDetector.onCrashDetected((result) => {
      this.emit('crashDetected', result);

      if (result.severity === CrashSeverity.CRITICAL || result.severity === CrashSeverity.HIGH) {
        this.triggerEmergencyFromCrash(result);
      }
    });

    sensorService.onSensorData((data: SensorData) => {
      this.latestSensorData = data;
    });

    this.sensorTimerId = BackgroundTimer.setInterval(() => {
      if (this.latestSensorData) {
        const crashResult = crashDetector.processSensorData(this.latestSensorData);
        if (crashResult) {
          this.emit('crashDetected', crashResult);
        }
      }
    }, SENSOR_UPDATE_INTERVAL);

    this.riskTimerId = BackgroundTimer.setInterval(() => {
      if (this.latestSensorData) {
        this.latestRiskScore = riskEngine.calculateRiskScore(this.latestSensorData);
        this.emit('riskScoreUpdate', this.latestRiskScore);

        if (this.latestRiskScore.overall >= 80) {
          this.emit('highRisk', this.latestRiskScore);
        }

        if (this.latestRiskScore.fatigue >= 70) {
          this.emit('fatigueWarning', {
            minutes: riskEngine.getFatigueDrivingMinutes(),
            risk: this.latestRiskScore.fatigue,
          });
        }
      }
    }, RISK_CALC_INTERVAL);

    this.uploadTimerId = BackgroundTimer.setInterval(async () => {
      if (this.latestSensorData && this.latestRiskScore) {
        try {
          await apiService.submitSensorData({
            accelerometer: this.latestSensorData.accelerometer,
            gyroscope: this.latestSensorData.gyroscope,
            location: {
              latitude: this.latestSensorData.location.latitude,
              longitude: this.latestSensorData.location.longitude,
              speed: this.latestSensorData.location.speed || 0,
            },
            riskScore: this.latestRiskScore,
          });
        } catch (error) {
          console.warn('Failed to upload sensor data:', error);
        }

        if (signalRService.isConnected()) {
          try {
            await signalRService.sendSensorData({
              accelerometer: this.latestSensorData.accelerometer,
              gyroscope: this.latestSensorData.gyroscope,
              speed: this.latestSensorData.location.speed || 0,
              riskScore: this.latestRiskScore.overall,
            });
          } catch (error) {
            console.warn('Failed to send SignalR data:', error);
          }
        }
      }
    }, API_UPLOAD_INTERVAL);

    this.emit('started', null);
  }

  private async triggerEmergencyFromCrash(result: {
    severity: CrashSeverity;
    impactForce: number;
    timestamp: number;
  }): Promise<void> {
    try {
      const location = sensorService.getLatestLocation();
      if (location) {
        const response = await apiService.triggerEmergency({
          latitude: location.latitude,
          longitude: location.longitude,
          speed: sensorService.getLatestSpeed(),
          severity: result.severity,
        });

        if (signalRService.isConnected()) {
          await signalRService.reportCrash({
            latitude: location.latitude,
            longitude: location.longitude,
            speed: sensorService.getLatestSpeed(),
            impactForce: result.impactForce,
            severity: result.severity,
          });
        }

        this.emit('emergencyTriggered', response.data);
      }
    } catch (error) {
      console.error('Failed to trigger emergency:', error);
      this.emit('emergencyTriggerFailed', error);
    }
  }

  async stop(): Promise<void> {
    if (!this.isRunning) return;
    this.isRunning = false;

    if (this.sensorTimerId) {
      BackgroundTimer.clearInterval(this.sensorTimerId);
      this.sensorTimerId = null;
    }

    if (this.uploadTimerId) {
      BackgroundTimer.clearInterval(this.uploadTimerId);
      this.uploadTimerId = null;
    }

    if (this.riskTimerId) {
      BackgroundTimer.clearInterval(this.riskTimerId);
      this.riskTimerId = null;
    }

    await sensorService.stop();
    crashDetector.reset();
    riskEngine.reset();

    this.emit('stopped', null);
  }

  getLatestRiskScore(): RiskScore | null {
    return this.latestRiskScore;
  }

  getLatestSensorData(): SensorData | null {
    return this.latestSensorData;
  }

  isServiceRunning(): boolean {
    return this.isRunning;
  }
}

export const backgroundService = new BackgroundService();
export default backgroundService;
