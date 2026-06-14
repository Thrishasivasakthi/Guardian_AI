import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  User,
  AuthState,
  LoginPayload,
  RegisterPayload,
  CrashEvent,
  EmergencyState,
  InsuranceReport,
  MonitoringSession,
  RiskScore,
  Alert,
  ApiResponse,
  PaginatedResponse,
} from '../types';

const API_BASE_URL = 'https://api.guardianai.com/v1';

class ApiService {
  private client: AxiosInstance;
  private token: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.client.interceptors.request.use(
      async (config: InternalAxiosRequestConfig) => {
        if (!this.token) {
          this.token = await AsyncStorage.getItem('auth_token');
        }
        if (this.token && config.headers) {
          config.headers.Authorization = `Bearer ${this.token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        if (error.response?.status === 401) {
          await this.refreshToken();
          return this.client(error.config!);
        }
        return Promise.reject(error);
      }
    );
  }

  private async refreshToken(): Promise<void> {
    const refreshToken = await AsyncStorage.getItem('refresh_token');
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
        refreshToken,
      });
      const { token, refreshToken: newRefresh } = response.data.data;
      this.token = token;
      await AsyncStorage.setItem('auth_token', token);
      await AsyncStorage.setItem('refresh_token', newRefresh);
    } catch {
      await AsyncStorage.multiRemove(['auth_token', 'refresh_token', 'user']);
      throw new Error('Session expired');
    }
  }

  setToken(token: string | null) {
    this.token = token;
  }

  async login(payload: LoginPayload): Promise<ApiResponse<AuthState>> {
    const response = await this.client.post<ApiResponse<AuthState>>('/auth/login', payload);
    if (response.data.success && response.data.data.token) {
      this.token = response.data.data.token;
      await AsyncStorage.setItem('auth_token', response.data.data.token);
      await AsyncStorage.setItem('refresh_token', response.data.data.refreshToken || '');
      await AsyncStorage.setItem('user', JSON.stringify(response.data.data.user));
    }
    return response.data;
  }

  async register(payload: RegisterPayload): Promise<ApiResponse<AuthState>> {
    const response = await this.client.post<ApiResponse<AuthState>>('/auth/register', payload);
    if (response.data.success && response.data.data.token) {
      this.token = response.data.data.token;
      await AsyncStorage.setItem('auth_token', response.data.data.token);
      await AsyncStorage.setItem('refresh_token', response.data.data.refreshToken || '');
      await AsyncStorage.setItem('user', JSON.stringify(response.data.data.user));
    }
    return response.data;
  }

  async logout(): Promise<void> {
    try {
      await this.client.post('/auth/logout');
    } catch {
      // Ignore logout errors
    } finally {
      this.token = null;
      await AsyncStorage.multiRemove(['auth_token', 'refresh_token', 'user']);
    }
  }

  async getProfile(): Promise<ApiResponse<User>> {
    const response = await this.client.get<ApiResponse<User>>('/auth/profile');
    return response.data;
  }

  async updateProfile(data: Partial<User>): Promise<ApiResponse<User>> {
    const response = await this.client.put<ApiResponse<User>>('/auth/profile', data);
    return response.data;
  }

  async getRiskScore(): Promise<ApiResponse<RiskScore>> {
    const response = await this.client.get<ApiResponse<RiskScore>>('/risk/current');
    return response.data;
  }

  async getRiskHistory(days: number): Promise<ApiResponse<RiskScore[]>> {
    const response = await this.client.get<ApiResponse<RiskScore[]>>('/risk/history', {
      params: { days },
    });
    return response.data;
  }

  async submitSensorData(data: {
    accelerometer: { x: number; y: number; z: number; magnitude: number };
    gyroscope: { x: number; y: number; z: number };
    location: { latitude: number; longitude: number; speed: number };
    riskScore: RiskScore;
  }): Promise<ApiResponse<void>> {
    const response = await this.client.post<ApiResponse<void>>('/sensors/data', data);
    return response.data;
  }

  async getCrashEvents(): Promise<ApiResponse<CrashEvent[]>> {
    const response = await this.client.get<ApiResponse<CrashEvent[]>>('/crashes');
    return response.data;
  }

  async getCrashEvent(id: string): Promise<ApiResponse<CrashEvent>> {
    const response = await this.client.get<ApiResponse<CrashEvent>>(`/crashes/${id}`);
    return response.data;
  }

  async createCrashEvent(data: Partial<CrashEvent>): Promise<ApiResponse<CrashEvent>> {
    const response = await this.client.post<ApiResponse<CrashEvent>>('/crashes', data);
    return response.data;
  }

  async updateCrashEvent(id: string, data: Partial<CrashEvent>): Promise<ApiResponse<CrashEvent>> {
    const response = await this.client.put<ApiResponse<CrashEvent>>(`/crashes/${id}`, data);
    return response.data;
  }

  async triggerEmergency(data: {
    latitude: number;
    longitude: number;
    speed: number;
    severity?: string;
  }): Promise<ApiResponse<EmergencyState>> {
    const response = await this.client.post<ApiResponse<EmergencyState>>('/emergency/trigger', data);
    return response.data;
  }

  async cancelEmergency(emergencyId: string): Promise<ApiResponse<void>> {
    const response = await this.client.post<ApiResponse<void>>(`/emergency/${emergencyId}/cancel`);
    return response.data;
  }

  async confirmEmergency(emergencyId: string): Promise<ApiResponse<void>> {
    const response = await this.client.post<ApiResponse<void>>(`/emergency/${emergencyId}/confirm`);
    return response.data;
  }

  async getEmergencyStatus(emergencyId: string): Promise<ApiResponse<EmergencyState>> {
    const response = await this.client.get<ApiResponse<EmergencyState>>(`/emergency/${emergencyId}`);
    return response.data;
  }

  async uploadAudioRecording(
    crashEventId: string,
    audioUri: string
  ): Promise<ApiResponse<{ url: string; transcription: string; aiSummary: string }>> {
    const formData = new FormData();
    formData.append('audio', {
      uri: audioUri,
      type: 'audio/m4a',
      name: `witness_${Date.now()}.m4a`,
    } as unknown as Blob);
    const response = await this.client.post(
      `/crashes/${crashEventId}/witness-audio`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return response.data;
  }

  async getInsuranceReports(): Promise<ApiResponse<InsuranceReport[]>> {
    const response = await this.client.get<ApiResponse<InsuranceReport[]>>('/insurance/reports');
    return response.data;
  }

  async createInsuranceReport(data: {
    crashEventId: string;
    insuranceProvider: string;
    policyNumber: string;
  }): Promise<ApiResponse<InsuranceReport>> {
    const response = await this.client.post<ApiResponse<InsuranceReport>>('/insurance/reports', data);
    return response.data;
  }

  async getInsuranceReport(id: string): Promise<ApiResponse<InsuranceReport>> {
    const response = await this.client.get<ApiResponse<InsuranceReport>>(`/insurance/reports/${id}`);
    return response.data;
  }

  async getMonitoringSessions(): Promise<ApiResponse<MonitoringSession[]>> {
    const response = await this.client.get<ApiResponse<MonitoringSession[]>>('/monitoring/sessions');
    return response.data;
  }

  async startMonitoringSession(): Promise<ApiResponse<MonitoringSession>> {
    const response = await this.client.post<ApiResponse<MonitoringSession>>('/monitoring/start');
    return response.data;
  }

  async endMonitoringSession(
    sessionId: string
  ): Promise<ApiResponse<MonitoringSession>> {
    const response = await this.client.post<ApiResponse<MonitoringSession>>(
      `/monitoring/${sessionId}/end`
    );
    return response.data;
  }

  async getAlerts(): Promise<ApiResponse<Alert[]>> {
    const response = await this.client.get<ApiResponse<Alert[]>>('/alerts');
    return response.data;
  }

  async acknowledgeAlert(alertId: string): Promise<ApiResponse<void>> {
    const response = await this.client.post<ApiResponse<void>>(`/alerts/${alertId}/acknowledge`);
    return response.data;
  }

  async getDashboardStats(): Promise<
    ApiResponse<{
      totalTrips: number;
      totalDistance: number;
      averageRisk: number;
      crashEvents: number;
      safeDrivingScore: number;
    }>
  > {
    const response = await this.client.get<
      ApiResponse<{
        totalTrips: number;
        totalDistance: number;
        averageRisk: number;
        crashEvents: number;
        safeDrivingScore: number;
      }>
    >('/dashboard/stats');
    return response.data;
  }
}

export const apiService = new ApiService();
export default apiService;
