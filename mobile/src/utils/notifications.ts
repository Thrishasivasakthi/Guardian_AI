import { Platform, PermissionsAndroid } from 'react-native';
import PushNotification from 'react-native-push-notification';
import { colors } from '../theme';

export function initializeNotifications(): void {
  PushNotification.configure({
    onNotification: function (notification) {
      console.log('NOTIFICATION:', notification);
    },
    permissions: {
      alert: true,
      badge: true,
      sound: true,
    },
    popInitialNotification: true,
    requestPermissions: Platform.OS === 'ios',
  });

  PushNotification.createChannel(
    {
      channelId: 'guardian-emergency',
      channelName: 'Emergency Alerts',
      channelDescription: 'Critical emergency notifications',
      importance: 5,
      vibrate: true,
      vibration: 1000,
      playSound: true,
      soundName: 'emergency',
    },
    () => {}
  );

  PushNotification.createChannel(
    {
      channelId: 'guardian-alerts',
      channelName: 'Safety Alerts',
      channelDescription: 'Risk and safety notifications',
      importance: 4,
      vibrate: true,
      vibration: 500,
      playSound: true,
    },
    () => {}
  );

  PushNotification.createChannel(
    {
      channelId: 'guardian-monitoring',
      channelName: 'Monitoring Status',
      channelDescription: 'Background monitoring notifications',
      importance: 2,
      vibrate: false,
      playSound: false,
    },
    () => {}
  );
}

export function sendEmergencyNotification(data: {
  title: string;
  message: string;
  emergencyId?: string;
}): void {
  PushNotification.localNotification({
    channelId: 'guardian-emergency',
    title: data.title,
    message: data.message,
    playSound: true,
    soundName: 'emergency',
    vibrate: true,
    vibration: 1000,
    priority: 'high',
    importance: 'high',
    ongoing: true,
    autoCancel: false,
    color: colors.emergency,
    smallIcon: 'ic_notification',
    largeIcon: 'ic_launcher',
  });
}

export function sendRiskAlert(data: {
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'danger';
}): void {
  const channelId =
    data.severity === 'danger' ? 'guardian-emergency' : 'guardian-alerts';

  PushNotification.localNotification({
    channelId,
    title: data.title,
    message: data.message,
    playSound: true,
    vibrate: true,
    priority: 'high',
    color:
      data.severity === 'danger'
        ? colors.emergency
        : data.severity === 'warning'
        ? colors.warning
        : colors.info,
  });
}

export function sendMonitoringNotification(message: string): void {
  PushNotification.localNotification({
    channelId: 'guardian-monitoring',
    title: 'Guardian AI',
    message,
    playSound: false,
    vibrate: false,
    ongoing: true,
    autoCancel: false,
  });
}

export function cancelAllNotifications(): void {
  PushNotification.cancelAllLocalNotifications();
}

export function clearEmergencyNotification(): void {
  PushNotification.cancelAllLocalNotifications();
}
