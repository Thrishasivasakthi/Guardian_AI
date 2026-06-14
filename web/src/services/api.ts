import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type {
  User, AuthTokens, LoginRequest, RegisterRequest,
  SensorData, RiskScore, RiskFactor, RiskPrediction,
  CrashEvent, EmergencyResponse, EmergencyContact,
  InsuranceReport, WitnessRecording,
  DashboardStats, DriverScore, LiveLocation, AnalyticsData,
  PaginatedResponse, ApiResponse,
} from '../types';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

let isRefreshing = false;
let failedQueue: { resolve: (token: string) => void; reject: (error: unknown) => void }[] = [];

const processQueue = (error: unknown, token: string | null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token!);
  });
  failedQueue = [];
};

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem('accessToken');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          if (originalRequest.headers) originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }
      originalRequest._retry = true;
      isRefreshing = true;
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        localStorage.clear();
        window.location.href = '/login';
        return Promise.reject(error);
      }
      try {
        const { data } = await axios.post<ApiResponse<AuthTokens>>('/api/auth/refresh', { refreshToken });
        const { accessToken, refreshToken: newRefresh, expiresAt } = data.data;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', newRefresh);
        localStorage.setItem('tokenExpiresAt', expiresAt);
        processQueue(null, accessToken);
        if (originalRequest.headers) originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        localStorage.clear();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (credentials: LoginRequest) =>
    api.post<ApiResponse<AuthTokens>>('/auth/login', credentials).then((r) => r.data.data),
  register: (data: RegisterRequest) =>
    api.post<ApiResponse<AuthTokens>>('/auth/register', data).then((r) => r.data.data),
  refreshToken: (refreshToken: string) =>
    api.post<ApiResponse<AuthTokens>>('/auth/refresh', { refreshToken }).then((r) => r.data.data),
  getProfile: () =>
    api.get<ApiResponse<User>>('/auth/profile').then((r) => r.data.data),
  updateProfile: (data: Partial<User>) =>
    api.put<ApiResponse<User>>('/auth/profile', data).then((r) => r.data.data),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post<ApiResponse<void>>('/auth/change-password', { currentPassword, newPassword }).then((r) => r.data),
};

export const riskApi = {
  submitSensorData: (data: SensorData) =>
    api.post<ApiResponse<SensorData>>('/risk/sensor-data', data).then((r) => r.data.data),
  getRiskScore: () =>
    api.get<ApiResponse<RiskScore>>('/risk/score').then((r) => r.data.data),
  getRiskHistory: (hours = 24) =>
    api.get<ApiResponse<RiskScore[]>>('/risk/history', { params: { hours } }).then((r) => r.data.data),
  getRiskPrediction: () =>
    api.get<ApiResponse<RiskPrediction>>('/risk/prediction').then((r) => r.data.data),
  getRiskFactors: () =>
    api.get<ApiResponse<RiskScore[]>>('/risk/history', { params: { hours: 1 } }).then((r) => {
      const latest = r.data.data;
      return latest && latest.length > 0 ? latest[0].factors : [] as RiskFactor[];
    }),
};

export const crashApi = {
  reportCrash: (data: Partial<CrashEvent>) =>
    api.post<ApiResponse<CrashEvent>>('/crash/report', data).then((r) => r.data.data),
  getCrashEvents: (page = 1, pageSize = 20) =>
    api.get<ApiResponse<CrashEvent[]>>('/crash/events', { params: { page, pageSize } }).then((r) => r.data.data),
  getCrashDetails: (id: string) =>
    api.get<ApiResponse<CrashEvent>>(`/crash/details/${id}`).then((r) => r.data.data),
  confirmCrash: (id: string, confirmed: boolean) =>
    api.put<ApiResponse<CrashEvent>>(`/crash/confirm/${id}`, { confirmed }).then((r) => r.data.data),
  setFalsePositive: (id: string, isFalsePositive: boolean) =>
    api.put<ApiResponse<CrashEvent>>(`/crash/confirm/${id}`, { confirmed: false, isFalsePositive }).then((r) => r.data.data),
};

export const emergencyApi = {
  triggerEmergency: (latitude: number, longitude: number) =>
    api.post<ApiResponse<EmergencyResponse>>('/emergency/trigger', { latitude, longitude }).then((r) => r.data.data),
  getActiveEmergency: () =>
    api.get<ApiResponse<EmergencyResponse[]>>('/emergency/history').then((r) => {
      const history = r.data.data;
      return Array.isArray(history) && history.length > 0 ? history[0] : null;
    }),
  cancelEmergency: (id: string) =>
    api.put<ApiResponse<EmergencyResponse>>(`/emergency/cancel/${id}`).then((r) => r.data.data),
  getEmergencyHistory: () =>
    api.get<ApiResponse<EmergencyResponse[]>>('/emergency/history').then((r) => r.data.data),
  getEmergencyContacts: () =>
    api.get<ApiResponse<EmergencyContact[]>>('/emergency/contacts').then((r) => r.data.data),
  addEmergencyContact: (contact: Omit<EmergencyContact, 'id'>) =>
    api.post<ApiResponse<EmergencyContact>>('/emergency/contacts', contact).then((r) => r.data.data),
  updateEmergencyContact: (id: string, contact: Partial<EmergencyContact>) =>
    api.put<ApiResponse<EmergencyContact>>(`/emergency/contacts/${id}`, contact).then((r) => r.data.data),
  deleteEmergencyContact: (id: string) =>
    api.delete(`/emergency/contacts/${id}`).then((r) => r.data),
};

export const insuranceApi = {
  generateReport: (crashEventId: string) =>
    api.post<ApiResponse<InsuranceReport>>('/insurance/generate-report', { crashEventId }).then((r) => r.data.data),
  getReports: (page = 1, pageSize = 20) =>
    api.get<ApiResponse<InsuranceReport[]>>('/insurance/reports', { params: { page, pageSize } }).then((r) => r.data.data),
  getReportDetails: (id: string) =>
    api.get<ApiResponse<InsuranceReport>>(`/insurance/report/${id}`).then((r) => r.data.data),
  downloadReportPdf: (id: string) =>
    api.get(`/insurance/report/${id}/pdf`, { responseType: 'blob' }).then((r) => r.data),
  submitClaim: (id: string) =>
    api.post<ApiResponse<InsuranceReport>>(`/insurance/submit-claim`, { reportId: id }).then((r) => r.data.data),
};

export const witnessApi = {
  startRecording: (crashEventId?: string) =>
    api.post<ApiResponse<WitnessRecording>>('/witness/start-recording', { crashEventId }).then((r) => r.data.data),
  stopRecording: (id: string) =>
    api.put<ApiResponse<WitnessRecording>>(`/witness/stop-recording/${id}`).then((r) => r.data.data),
  getTranscriptions: () =>
    api.get<ApiResponse<WitnessRecording[]>>('/witness/transcriptions').then((r) => r.data.data),
  getRecordingDetails: (id: string) =>
    api.get<ApiResponse<WitnessRecording>>(`/witness/summary/${id}`).then((r) => r.data.data),
};

export const dashboardApi = {
  getDashboardStats: () =>
    api.get<ApiResponse<DashboardStats>>('/dashboard/stats').then((r) => r.data.data),
  getIncidentHistory: (page = 1, pageSize = 10) =>
    api.get<ApiResponse<PaginatedResponse<CrashEvent>>>('/dashboard/incidents', { params: { page, pageSize } }).then((r) => r.data.data),
  getDriverScore: () =>
    api.get<ApiResponse<DriverScore>>('/dashboard/driver-score').then((r) => r.data.data),
  getLiveLocations: () =>
    api.get<ApiResponse<LiveLocation[]>>('/dashboard/live-locations').then((r) => r.data.data),
  getAnalytics: (period = '30d') =>
    api.get<ApiResponse<AnalyticsData>>('/dashboard/analytics', { params: { period } }).then((r) => r.data.data),
};

export default api;
