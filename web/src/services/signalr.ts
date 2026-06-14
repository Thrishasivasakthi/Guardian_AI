import * as signalR from '@microsoft/signalr';
import type { EmergencyAlert, SensorData, RiskScore, LiveLocation } from '../types';

type SignalREventMap = {
  emergencyAlert: (alert: EmergencyAlert) => void;
  sensorDataUpdate: (data: SensorData) => void;
  riskScoreUpdate: (score: RiskScore) => void;
  locationUpdate: (location: LiveLocation) => void;
  connectionStateChanged: (state: signalR.HubConnectionState) => void;
};

class SignalRManager {
  private connection: signalR.HubConnection | null = null;
  private listeners: Map<string, Set<Function>> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectInterval = 3000;
  private isConnecting = false;

  async start(): Promise<void> {
    if (this.connection?.state === signalR.HubConnectionState.Connected || this.isConnecting) {
      return;
    }
    this.isConnecting = true;
    const token = localStorage.getItem('accessToken');

    this.connection = new signalR.HubConnectionBuilder()
      .withUrl('/hubs/alert', {
        accessTokenFactory: () => token || '',
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
      })
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: (retryContext) => {
          const delay = Math.min(
            this.reconnectInterval * Math.pow(2, retryContext.previousRetryCount),
            30000
          );
          return delay;
        },
      })
      .configureLogging(signalR.LogLevel.Information)
      .build();

    this.connection.onreconnecting(() => {
      this.emit('connectionStateChanged', signalR.HubConnectionState.Reconnecting);
    });

    this.connection.onreconnected(() => {
      this.reconnectAttempts = 0;
      this.emit('connectionStateChanged', signalR.HubConnectionState.Connected);
    });

    this.connection.onclose((error) => {
      this.emit('connectionStateChanged', signalR.HubConnectionState.Disconnected);
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        setTimeout(() => this.start(), this.reconnectInterval * this.reconnectAttempts);
      }
    });

    this.connection.on('EmergencyAlert', (alert: EmergencyAlert) => {
      this.emit('emergencyAlert', alert);
    });

    this.connection.on('SensorDataUpdate', (data: SensorData) => {
      this.emit('sensorDataUpdate', data);
    });

    this.connection.on('RiskScoreUpdate', (score: RiskScore) => {
      this.emit('riskScoreUpdate', score);
    });

    this.connection.on('LocationUpdate', (location: LiveLocation) => {
      this.emit('locationUpdate', location);
    });

    try {
      await this.connection.start();
      this.reconnectAttempts = 0;
      this.emit('connectionStateChanged', signalR.HubConnectionState.Connected);
    } catch (error) {
      console.error('SignalR connection failed:', error);
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        setTimeout(() => this.start(), this.reconnectInterval * this.reconnectAttempts);
      }
    } finally {
      this.isConnecting = false;
    }
  }

  async stop(): Promise<void> {
    if (this.connection) {
      await this.connection.stop();
      this.connection = null;
    }
  }

  on<K extends keyof SignalREventMap>(event: K, callback: SignalREventMap[K]): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
    return () => {
      this.listeners.get(event)?.delete(callback);
    };
  }

  private emit(event: string, ...args: unknown[]): void {
    this.listeners.get(event)?.forEach((callback) => {
      try {
        callback(...args);
      } catch (error) {
        console.error(`Error in SignalR listener for ${event}:`, error);
      }
    });
  }

  getConnectionState(): signalR.HubConnectionState {
    return this.connection?.state ?? signalR.HubConnectionState.Disconnected;
  }

  async joinGroup(groupName: string): Promise<void> {
    if (this.connection?.state === signalR.HubConnectionState.Connected) {
      await this.connection.invoke('JoinGroup', groupName);
    }
  }

  async leaveGroup(groupName: string): Promise<void> {
    if (this.connection?.state === signalR.HubConnectionState.Connected) {
      await this.connection.invoke('LeaveGroup', groupName);
    }
  }

  async sendMessage(method: string, ...args: unknown[]): Promise<void> {
    if (this.connection?.state === signalR.HubConnectionState.Connected) {
      await this.connection.invoke(method, ...args);
    }
  }
}

export const signalRManager = new SignalRManager();
