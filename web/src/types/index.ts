export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  profileImageUrl?: string;
  dateOfBirth?: string;
  licenseNumber?: string;
  createdAt: string;
  lastLoginAt?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
}

export interface SensorData {
  id: string;
  userId: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  speed: number;
  acceleration: { x: number; y: number; z: number };
  gyroscope: { x: number; y: number; z: number };
  heading: number;
  altitude?: number;
  accuracy?: number;
  batteryLevel?: number;
}

export interface RiskFactor {
  name: string;
  score: number;
  weight: number;
  description: string;
  trend?: string;
}

export interface RiskScore {
  id?: string;
  score: number;
  riskLevel: string;
  factors: RiskFactor[];
  fatigueLevel: number;
  distractionLevel: number;
  speedRisk: number;
  timestamp: string;
  warningMessage?: string;
}

export interface RiskPrediction {
  fatigueProbability: number;
  distractionProbability: number;
  crashProbability: number;
  speedRiskScore: number;
  timeToFatigueMinutes: number;
  recommendation: string;
  warnings: string[];
}

export interface CrashEvent {
  id: string;
  userId?: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  severity: string;
  impactForce: number;
  isConfirmed: boolean;
  isFalsePositive: boolean;
  aiSummary: string;
}

export interface EmergencyResponse {
  id: string;
  userId?: string;
  latitude: number;
  longitude: number;
  status: string;
  triggeredAt: string;
  respondedAt?: string;
  contacts?: EmergencyContact[];
  aiSummary?: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phoneNumber: string;
  email?: string;
  isPrimary?: boolean;
}

export interface EmergencyAlert {
  id: string;
  userId: string;
  type: string;
  severity: string;
  message: string;
  timestamp: string;
  acknowledged: boolean;
}

export interface InsuranceReport {
  id: string;
  crashEventId: string;
  createdAt: string;
  status?: string;
  reportData: string;
  pdfUrl?: string;
  claimStatus?: string;
}

export interface WitnessRecording {
  id: string;
  recordingId?: string;
  userId?: string;
  crashEventId?: string;
  startedAt?: string;
  endedAt?: string;
  timestamp?: string;
  duration: number;
  audioUrl?: string;
  transcription?: string;
  aiSummary?: string;
  status?: string;
}

export interface DashboardStats {
  totalIncidents: number;
  activeAlerts: number;
  averageRiskScore: number;
  daysWithoutIncident: number;
  riskTrend: { date: string; score: number }[];
  recentIncidents: CrashEvent[];
  driverScore: number;
  totalDrivingHours: number;
  totalMilesDriven: number;
  emergencyCount: number;
  crashCount: number;
  lastUpdated?: string;
}

export interface DriverScore {
  overallScore: number;
  speedScore: number;
  brakingScore: number;
  accelerationScore: number;
  corneringScore: number;
  fatigueScore: number;
  distractionScore: number;
  period: string;
  calculatedAt: string;
}

export interface LiveLocation {
  userId: string;
  userName: string;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  lastUpdate: string;
  status: string;
}

export interface AnalyticsData {
  dailyIncidents: { date: string; incidentCount: number; averageRiskScore: number }[];
  severityBreakdown: { severity: string; count: number }[];
  peakIncidentHours: { hour: number; count: number }[];
  riskDistribution: { range: string; count: number }[];
  averageResponseTime: number;
  falsePositiveRate: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}
