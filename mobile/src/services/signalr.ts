import * as SignalR from '@microsoft/signalr';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EmergencyState, CrashEvent, Alert, RiskScore } from '../types';

const SIGNALR_URL = 'https://api.guardianai.com/hubs/guardian';

type SignalREventCallback<T = unknown> = (data: T) => void;

class SignalRService {
  private connection: SignalR.HubConnection | null = null;
  private listeners: Map<string, Set<SignalREventCallback>> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private isConnecting = false;

  async start(): Promise<void> {
    if (this.connection?.state === SignalR.HubConnectionState.Connected) {
      return;
    }

    if (this.isConnecting) {
      return;
    }

    this.isConnecting = true;

    try {
      const token = await AsyncStorage.getItem('auth_token');

      this.connection = new SignalR.HubConnectionBuilder()
        .withUrl(SIGNALR_URL, {
          accessTokenFactory: () => token || '',
          transport: SignalR.HttpTransportType.WebSockets | SignalR.HttpTransportType.LongPolling,
        })
        .withAutomaticReconnect({
          nextRetryDelayInMilliseconds: (retryContext) => {
            const delay = Math.min(
              1000 * Math.pow(2, retryContext.previousRetryCount),
              30000
            );
            return delay;
          },
        })
        .configureLogging(SignalR.LogLevel.Warning)
        .build();

      this.connection.onclose((error) => {
        this.isConnecting = false;
        if (error) {
          console.warn('SignalR connection closed with error:', error.message);
          this.scheduleReconnect();
        }
      });

      this.connection.onreconnecting(() => {
        console.log('SignalR reconnecting...');
      });

      this.connection.onreconnected((connectionId) => {
        console.log('SignalR reconnected:', connectionId);
        this.reconnectAttempts = 0;
      });

      await this.connection.start();
      this.isConnecting = false;
      this.reconnectAttempts = 0;

      this.registerBaseListeners();
      this.emit('connected', null);
    } catch (error) {
      this.isConnecting = false;
      console.error('SignalR connection error:', error);
      this.scheduleReconnect();
    }
  }

  private registerBaseListeners(): void {
    if (!this.connection) return;

    this.connection.on('EmergencyUpdate', (data: EmergencyState) => {
      this.emit('emergencyUpdate', data);
    });

    this.connection.on('CrashDetected', (data: CrashEvent) => {
      this.emit('crashDetected', data);
    });

    this.connection.on('AlertReceived', (data: Alert) => {
      this.emit('alertReceived', data);
    });

    this.connection.on('RiskScoreUpdate', (data: RiskScore) => {
      this.emit('riskScoreUpdate', data);
    });

    this.connection.on('LocationShared', (data: { latitude: number; longitude: number; userId: string }) => {
      this.emit('locationShared', data);
    });

    this.connection.on('WitnessStatementProcessed', (data: { crashEventId: string; transcription: string; aiSummary: string }) => {
      this.emit('witnessProcessed', data);
    });

    this.connection.on('InsuranceReportUpdate', (data: { reportId: string; status: string; claimNumber?: string }) => {
      this.emit('insuranceUpdate', data);
    });
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max SignalR reconnect attempts reached');
      this.emit('maxReconnectReached', null);
      return;
    }

    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    this.reconnectAttempts++;

    this.reconnectTimer = setTimeout(() => {
      this.start();
    }, delay);
  }

  on<T = unknown>(event: string, callback: SignalREventCallback<T>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback as SignalREventCallback);

    return () => {
      const eventListeners = this.listeners.get(event);
      if (eventListeners) {
        eventListeners.delete(callback as SignalREventCallback);
      }
    };
  }

  private emit(event: string, data: unknown): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach((callback) => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in SignalR listener for ${event}:`, error);
        }
      });
    }
  }

  async invoke(method: string, ...args: unknown[]): Promise<unknown> {
    if (this.connection?.state !== SignalR.HubConnectionState.Connected) {
      throw new Error('SignalR not connected');
    }
    return this.connection.invoke(method, ...args);
  }

  async sendLocationUpdate(latitude: number, longitude: number, speed: number): Promise<void> {
    if (this.connection?.state === SignalR.HubConnectionState.Connected) {
      await this.connection.invoke('UpdateLocation', { latitude, longitude, speed });
    }
  }

  async sendSensorData(data: {
    accelerometer: { x: number; y: number; z: number; magnitude: number };
    gyroscope: { x: number; y: number; z: number };
    speed: number;
    riskScore: number;
  }): Promise<void> {
    if (this.connection?.state === SignalR.HubConnectionState.Connected) {
      await this.connection.invoke('ReceiveSensorData', data);
    }
  }

  async reportCrash(data: {
    latitude: number;
    longitude: number;
    speed: number;
    impactForce: number;
    severity: string;
  }): Promise<void> {
    if (this.connection?.state === SignalR.HubConnectionState.Connected) {
      await this.connection.invoke('ReportCrash', data);
    }
  }

  async shareLocationWithEmergency(emergencyId: string): Promise<void> {
    if (this.connection?.state === SignalR.HubConnectionState.Connected) {
      await this.connection.invoke('ShareLocation', emergencyId);
    }
  }

  async stopLocationSharing(emergencyId: string): Promise<void> {
    if (this.connection?.state === SignalR.HubConnectionState.Connected) {
      await this.connection.invoke('StopLocationSharing', emergencyId);
    }
  }

  getConnectionState(): SignalR.HubConnectionState | null {
    return this.connection?.state ?? null;
  }

  isConnected(): boolean {
    return this.connection?.state === SignalR.HubConnectionState.Connected;
  }

  async stop(): Promise<void> {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.reconnectAttempts = this.maxReconnectAttempts;

    if (this.connection) {
      await this.connection.stop();
      this.connection = null;
    }
    this.isConnecting = false;
  }
}

export const signalRService = new SignalRService();
export default signalRService;
