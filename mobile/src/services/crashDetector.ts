import { SensorData, AccelerometerData, GyroscopeData, CrashSeverity } from '../types';

interface CrashDetectionResult {
  detected: boolean;
  severity: CrashSeverity;
  impactForce: number;
  confidence: number;
  timestamp: number;
  description: string;
}

interface SensorBuffer {
  accelerometer: AccelerometerData[];
  gyroscope: GyroscopeData[];
  timestamps: number[];
}

const GRAVITY = 9.81;
const IMPACT_THRESHOLD_LOW = 2.5 * GRAVITY;
const IMPACT_THRESHOLD_MEDIUM = 4.0 * GRAVITY;
const IMPACT_THRESHOLD_HIGH = 6.0 * GRAVITY;
const IMPACT_THRESHOLD_CRITICAL = 9.0 * GRAVITY;
const BRAKING_THRESHOLD = -3.0 * GRAVITY;
const BUFFER_SIZE = 50;
const POST_IMPACT_INACTIVITY_THRESHOLD = 3000;
const ANGULAR_VELOCITY_THRESHOLD = 3.0;
const SENSOR_FUSION_WEIGHT_ACCEL = 0.7;
const SENSOR_FUSION_WEIGHT_GYRO = 0.3;

class CrashDetector {
  private buffer: SensorBuffer = {
    accelerometer: [],
    gyroscope: [],
    timestamps: [],
  };
  private lastImpactTime = 0;
  private impactCooldown = 5000;
  private isPostImpact = false;
  private postImpactStartTime = 0;
  private callback: ((result: CrashDetectionResult) => void) | null = null;
  private sensitivity: 'low' | 'medium' | 'high' = 'medium';

  setSensitivity(level: 'low' | 'medium' | 'high'): void {
    this.sensitivity = level;
  }

  private getSensitivityMultiplier(): number {
    switch (this.sensitivity) {
      case 'low':
        return 1.4;
      case 'medium':
        return 1.0;
      case 'high':
        return 0.7;
      default:
        return 1.0;
    }
  }

  onCrashDetected(callback: (result: CrashDetectionResult) => void): void {
    this.callback = callback;
  }

  processSensorData(data: SensorData): CrashDetectionResult | null {
    const now = Date.now();

    this.buffer.accelerometer.push(data.accelerometer);
    this.buffer.gyroscope.push(data.gyroscope);
    this.buffer.timestamps.push(now);

    if (this.buffer.accelerometer.length > BUFFER_SIZE) {
      this.buffer.accelerometer.shift();
      this.buffer.gyroscope.shift();
      this.buffer.timestamps.shift();
    }

    if (now - this.lastImpactTime < this.impactCooldown) {
      return null;
    }

    const multi = this.getSensitivityMultiplier();
    const impactResult = this.detectImpact(data.accelerometer, multi);

    if (impactResult) {
      if (this.isPostImpact) {
        this.isPostImpact = false;
      }
      this.lastImpactTime = now;

      const severity = this.classifySeverity(impactResult.impactForce);
      const sensorFusionResult = this.sensorFusionAnalysis(data);
      const confidence = this.calculateConfidence(impactResult, sensorFusionResult);

      const result: CrashDetectionResult = {
        detected: true,
        severity,
        impactForce: impactResult.impactForce,
        confidence,
        timestamp: now,
        description: this.generateDescription(severity, impactResult.impactForce, data),
      };

      if (this.callback) {
        this.callback(result);
      }

      return result;
    }

    const brakingResult = this.detectHardBraking(data.accelerometer, multi);
    if (brakingResult) {
      const severity = CrashSeverity.LOW;
      const result: CrashDetectionResult = {
        detected: true,
        severity,
        impactForce: brakingResult.deceleration,
        confidence: 0.6,
        timestamp: now,
        description: `Hard braking detected at ${Math.abs(brakingResult.deceleration / GRAVITY).toFixed(1)}g deceleration.`,
      };

      if (this.callback) {
        this.callback(result);
      }

      return result;
    }

    if (this.isPostImpact) {
      const timeSinceImpact = now - this.postImpactStartTime;
      const currentSpeed = data.location?.speed || 0;

      if (timeSinceImpact > POST_IMPACT_INACTIVITY_THRESHOLD && currentSpeed < 1) {
        const result: CrashDetectionResult = {
          detected: true,
          severity: CrashSeverity.HIGH,
          impactForce: 0,
          confidence: 0.85,
          timestamp: now,
          description:
            'Post-impact inactivity detected. Vehicle stopped after impact event.',
        };

        if (this.callback) {
          this.callback(result);
        }

        this.isPostImpact = false;
        return result;
      }
    }

    return null;
  }

  private detectImpact(
    accel: AccelerometerData,
    sensitivityMultiplier: number
  ): { impactForce: number; direction: string } | null {
    const absX = Math.abs(accel.x);
    const absY = Math.abs(accel.y);
    const absZ = Math.abs(accel.z - GRAVITY);

    const impactThreshold = IMPACT_THRESHOLD_LOW * sensitivityMultiplier;

    if (absZ > impactThreshold || absX > impactThreshold || absY > impactThreshold) {
      const impactForce = Math.max(absX, absY, absZ);
      let direction = 'omnidirectional';

      if (absX > absY && absX > absZ) {
        direction = accel.x > 0 ? 'lateral-right' : 'lateral-left';
      } else if (absY > absX && absY > absZ) {
        direction = accel.y > 0 ? 'forward' : 'rearward';
      } else if (absZ > absX && absZ > absY) {
        direction = 'vertical';
      }

      const recentImpacts = this.buffer.accelerometer.filter(
        (a) => Math.max(Math.abs(a.x), Math.abs(a.y), Math.abs(a.z - GRAVITY)) > impactThreshold
      ).length;

      if (recentImpacts >= 2) {
        return { impactForce, direction };
      }
    }

    return null;
  }

  private detectHardBraking(
    accel: AccelerometerData,
    sensitivityMultiplier: number
  ): { deceleration: number } | null {
    const brakingThreshold = BRAKING_THRESHOLD * sensitivityMultiplier;

    if (accel.y < brakingThreshold) {
      const recentBraking = this.buffer.accelerometer.filter(
        (a) => a.y < brakingThreshold * 0.8
      ).length;

      if (recentBraking >= 3) {
        return { deceleration: accel.y };
      }
    }

    return null;
  }

  private sensorFusionAnalysis(data: SensorData): {
    rollRate: number;
    pitchRate: number;
    yawRate: number;
    combinedForce: number;
  } {
    const gyro = data.gyroscope;
    const accel = data.accelerometer;

    const rollRate = Math.abs(gyro.x);
    const pitchRate = Math.abs(gyro.y);
    const yawRate = Math.abs(gyro.z);

    const accelForce = accel.magnitude / GRAVITY;
    const gyroForce = Math.sqrt(gyro.x ** 2 + gyro.y ** 2 + gyro.z ** 2);

    const combinedForce =
      SENSOR_FUSION_WEIGHT_ACCEL * accelForce +
      SENSOR_FUSION_WEIGHT_GYRO * gyroForce;

    return {
      rollRate,
      pitchRate,
      yawRate,
      combinedForce,
    };
  }

  private classifySeverity(impactForce: number): CrashSeverity {
    const multi = this.getSensitivityMultiplier();
    const adjustedForce = impactForce / multi;

    if (adjustedForce >= IMPACT_THRESHOLD_CRITICAL) {
      return CrashSeverity.CRITICAL;
    } else if (adjustedForce >= IMPACT_THRESHOLD_HIGH) {
      return CrashSeverity.HIGH;
    } else if (adjustedForce >= IMPACT_THRESHOLD_MEDIUM) {
      return CrashSeverity.MODERATE;
    }
    return CrashSeverity.LOW;
  }

  private calculateConfidence(
    impactResult: { impactForce: number; direction: string },
    fusionResult: { rollRate: number; pitchRate: number; yawRate: number; combinedForce: number }
  ): number {
    let confidence = 0.5;

    const impactGForce = impactResult.impactForce / GRAVITY;
    if (impactGForce > 8) confidence += 0.3;
    else if (impactGForce > 5) confidence += 0.2;
    else if (impactGForce > 3) confidence += 0.1;

    const totalAngularVelocity =
      fusionResult.rollRate + fusionResult.pitchRate + fusionResult.yawRate;
    if (totalAngularVelocity > ANGULAR_VELOCITY_THRESHOLD) {
      confidence += 0.15;
    }

    if (fusionResult.combinedForce > 4) {
      confidence += 0.1;
    }

    if (this.buffer.accelerometer.length >= 10) {
      const variance = this.calculateAccelVariance();
      if (variance > 2) {
        confidence += 0.05;
      }
    }

    return Math.min(confidence, 0.95);
  }

  private calculateAccelVariance(): number {
    const magnitudes = this.buffer.accelerometer.map(
      (a) => a.magnitude
    );
    const mean = magnitudes.reduce((sum, m) => sum + m, 0) / magnitudes.length;
    const squaredDiffs = magnitudes.map((m) => (m - mean) ** 2);
    const variance = squaredDiffs.reduce((sum, d) => sum + d, 0) / squaredDiffs.length;
    return variance;
  }

  private generateDescription(
    severity: CrashSeverity,
    impactForce: number,
    data: SensorData
  ): string {
    const gForce = (impactForce / GRAVITY).toFixed(1);
    const speed = data.location?.speed
      ? (data.location.speed * 3.6).toFixed(0)
      : 'unknown';

    switch (severity) {
      case CrashSeverity.CRITICAL:
        return `Severe impact detected at ${gForce}g force while traveling at ${speed} km/h. Emergency services have been notified.`;
      case CrashSeverity.HIGH:
        return `Significant impact detected at ${gForce}g force at ${speed} km/h. Checking for injuries.`;
      case CrashSeverity.MODERATE:
        return `Moderate impact of ${gForce}g detected at ${speed} km/h. Please check vehicle condition.`;
      case CrashSeverity.LOW:
        return `Minor impact of ${gForce}g detected at ${speed} km/h. Monitor situation.`;
      default:
        return `Impact event detected at ${gForce}g force.`;
    }
  }

  reset(): void {
    this.buffer = { accelerometer: [], gyroscope: [], timestamps: [] };
    this.lastImpactTime = 0;
    this.isPostImpact = false;
    this.postImpactStartTime = 0;
  }
}

export const crashDetector = new CrashDetector();
export default crashDetector;
