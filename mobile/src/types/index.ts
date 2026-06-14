export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  profilePhoto?: string;
  emergencyContacts: EmergencyContact[];
  createdAt: string;
  updatedAt: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relationship: string;
  isPrimary: boolean;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
  biometricToken?: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
}

export interface SensorData {
  accelerometer: AccelerometerData;
  gyroscope: GyroscopeData;
  location: LocationData;
  timestamp: number;
}

export interface AccelerometerData {
  x: number;
  y: number;
  z: number;
  magnitude: number;
}

export interface GyroscopeData {
  x: number;
  y: number;
  z: number;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  altitude: number | null;
  accuracy: number;
  speed: number | null;
  heading: number | null;
  timestamp: number;
}

export interface RiskScore {
  overall: number;
  speed: number;
  acceleration: number;
  cornering: number;
  timeOfDay: number;
  fatigue: number;
  phoneUsage: number;
  weather?: number;
  timestamp: number;
}

export interface CrashEvent {
  id: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  severity: CrashSeverity;
  impactForce: number;
  speed: number;
  description?: string;
  audioRecordingUrl?: string;
  witnessStatements: WitnessStatement[];
  aiSummary?: string;
  insuranceReportId?: string;
  status: CrashEventStatus;
  sensorData: SensorSnapshot;
}

export interface SensorSnapshot {
  accelerometer: AccelerometerData;
  gyroscope: GyroscopeData;
  speed: number;
  heading: number;
}

export enum CrashSeverity {
  LOW = 'low',
  MODERATE = 'moderate',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum CrashEventStatus {
  DETECTED = 'detected',
  CONFIRMED = 'confirmed',
  FALSE_ALAM = 'false_alarm',
  RESOLVED = 'resolved',
  REPORTED = 'reported',
}

export interface EmergencyState {
  isActive: boolean;
  emergencyId: string | null;
  startedAt: string | null;
  countdown: number;
  locationSharingEnabled: boolean;
  contactsNotified: boolean;
  aiSummary: string | null;
}

export interface WitnessStatement {
  id: string;
  audioUrl: string;
  transcription: string;
  aiSummary: string;
  recordedAt: string;
  duration: number;
}

export interface InsuranceReport {
  id: string;
  crashEventId: string;
  userId: string;
  insuranceProvider: string;
  policyNumber: string;
  reportData: CrashEvent;
  status: ReportStatus;
  submittedAt: string;
  processedAt?: string;
  claimNumber?: string;
}

export enum ReportStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  REJECTED = 'rejected',
}

export interface Alert {
  id: string;
  type: AlertType;
  message: string;
  severity: AlertSeverity;
  timestamp: string;
  acknowledged: boolean;
}

export enum AlertType {
  RISK_HIGH = 'risk_high',
  RISK_CRITICAL = 'risk_critical',
  FATIGUE = 'fatigue',
  DISTRACTION = 'distraction',
  SPEED_WARNING = 'speed_warning',
  CRASH_DETECTED = 'crash_detected',
  EMERGENCY = 'emergency',
  SYSTEM = 'system',
}

export enum AlertSeverity {
  INFO = 'info',
  WARNING = 'warning',
  DANGER = 'danger',
  CRITICAL = 'critical',
}

export interface MonitoringSession {
  id: string;
  startedAt: string;
  endedAt?: string;
  totalDistance: number;
  averageSpeed: number;
  maxSpeed: number;
  riskEvents: number;
  crashEvents: number;
  averageRiskScore: number;
}

export interface AppSettings {
  crashDetectionSensitivity: 'low' | 'medium' | 'high';
  backgroundMonitoring: boolean;
  pushNotifications: boolean;
  emergencyAutoContact: boolean;
  emergencyCountdown: number;
  voiceRecordingEnabled: boolean;
  locationSharingDefault: boolean;
  speedLimit: number;
  fatigueTimerMinutes: number;
  darkMode: boolean;
}

export interface NavigationParamList {
  Login: undefined;
  Register: undefined;
  MainTabs: undefined;
  Dashboard: undefined;
  RiskMonitor: undefined;
  Emergency: { emergencyId?: string };
  CrashHistory: undefined;
  CrashDetail: { crashId: string };
  Insurance: undefined;
  InsuranceDetail: { reportId: string };
  Witness: { crashEventId: string };
  Profile: undefined;
  Settings: undefined;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
