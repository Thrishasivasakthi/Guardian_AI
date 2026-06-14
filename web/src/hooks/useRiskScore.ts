import { useState, useEffect, useCallback, useRef } from 'react';
import { riskApi } from '../services/api';
import { signalRManager } from '../services/signalr';
import type { RiskScore, RiskFactor } from '../types';

interface RiskScoreState {
  currentScore: RiskScore | null;
  history: RiskScore[];
  factors: RiskFactor[];
  prediction: string;
  confidence: number;
  recommendedAction: string;
  isLoading: boolean;
  error: string | null;
  isMonitoring: boolean;
}

export const useRiskScore = () => {
  const [state, setState] = useState<RiskScoreState>({
    currentScore: null,
    history: [],
    factors: [],
    prediction: '',
    confidence: 0,
    recommendedAction: '',
    isLoading: false,
    error: null,
    isMonitoring: false,
  });
  const intervalRef = useRef<number | null>(null);

  const fetchRiskScore = useCallback(async () => {
    try {
      const [score, history] = await Promise.all([
        riskApi.getRiskScore(),
        riskApi.getRiskHistory(24),
      ]);
      setState((prev) => ({
        ...prev,
        currentScore: score,
        factors: score?.factors || [],
        prediction: score?.warningMessage || '',
        confidence: 0,
        recommendedAction: score?.warningMessage || '',
        history: Array.isArray(history) ? history : [],
        isLoading: false,
        error: null,
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to fetch risk score',
      }));
    }
  }, []);

  const startMonitoring = useCallback(() => {
    fetchRiskScore();
    intervalRef.current = window.setInterval(fetchRiskScore, 5000);
    setState((prev) => ({ ...prev, isMonitoring: true }));

    signalRManager.on('riskScoreUpdate', (score: RiskScore) => {
      setState((prev) => ({
        ...prev,
        currentScore: score,
        factors: score?.factors || [],
        prediction: score?.warningMessage || '',
        confidence: 0,
        recommendedAction: score?.warningMessage || '',
      }));
    });
  }, [fetchRiskScore]);

  const stopMonitoring = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setState((prev) => ({ ...prev, isMonitoring: false }));
  }, []);

  useEffect(() => {
    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return { ...state, fetchRiskScore, startMonitoring, stopMonitoring };
};
