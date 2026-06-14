import { useEffect, useRef, useState, useCallback } from 'react';
import { crashDetector } from '../services/crashDetector';
import { SensorData, CrashSeverity } from '../types';

interface CrashDetectionResult {
  detected: boolean;
  severity: CrashSeverity;
  impactForce: number;
  confidence: number;
  timestamp: number;
  description: string;
}

interface UseCrashDetectionReturn {
  lastCrash: CrashDetectionResult | null;
  crashHistory: CrashDetectionResult[];
  isMonitoring: boolean;
  sensitivity: 'low' | 'medium' | 'high';
  setSensitivity: (level: 'low' | 'medium' | 'high') => void;
  startMonitoring: () => void;
  stopMonitoring: () => void;
  processSensorData: (data: SensorData) => void;
  clearLastCrash: () => void;
}

export function useCrashDetection(): UseCrashDetectionReturn {
  const [lastCrash, setLastCrash] = useState<CrashDetectionResult | null>(null);
  const [crashHistory, setCrashHistory] = useState<CrashDetectionResult[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [sensitivity, setSensitivityState] = useState<'low' | 'medium' | 'high'>('medium');
  const callbackRef = useRef<((result: CrashDetectionResult) => void) | null>(null);

  useEffect(() => {
    callbackRef.current = (result: CrashDetectionResult) => {
      setLastCrash(result);
      setCrashHistory((prev) => [result, ...prev].slice(0, 50));
    };

    crashDetector.onCrashDetected((result) => {
      if (callbackRef.current) {
        callbackRef.current(result);
      }
    });

    return () => {
      crashDetector.onCrashDetected(() => {});
    };
  }, []);

  const setSensitivity = useCallback((level: 'low' | 'medium' | 'high') => {
    setSensitivityState(level);
    crashDetector.setSensitivity(level);
  }, []);

  const startMonitoring = useCallback(() => {
    setIsMonitoring(true);
  }, []);

  const stopMonitoring = useCallback(() => {
    setIsMonitoring(false);
    crashDetector.reset();
  }, []);

  const processSensorData = useCallback(
    (data: SensorData) => {
      if (!isMonitoring) return;

      const result = crashDetector.processSensorData(data);
      if (result && callbackRef.current) {
        callbackRef.current(result);
      }
    },
    [isMonitoring]
  );

  const clearLastCrash = useCallback(() => {
    setLastCrash(null);
  }, []);

  return {
    lastCrash,
    crashHistory,
    isMonitoring,
    sensitivity,
    setSensitivity,
    startMonitoring,
    stopMonitoring,
    processSensorData,
    clearLastCrash,
  };
}

export default useCrashDetection;
