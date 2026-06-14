import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Text } from 'react-native-paper';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, borderRadius, spacing, shadows } from '../theme';
import { Alert, AlertType, AlertSeverity } from '../types';

interface AlertCardProps {
  alert: Alert;
  onPress?: () => void;
  onDismiss?: () => void;
}

function getAlertIcon(type: AlertType): string {
  switch (type) {
    case AlertType.CRASH_DETECTED:
      return 'car-crash';
    case AlertType.EMERGENCY:
      return 'warning';
    case AlertType.RISK_CRITICAL:
      return 'alert-circle';
    case AlertType.RISK_HIGH:
      return 'alert';
    case AlertType.FATIGUE:
      return 'bed';
    case AlertType.DISTRACTION:
      return 'phone-portrait';
    case AlertType.SPEED_WARNING:
      return 'speedometer';
    default:
      return 'information-circle';
  }
}

function getAlertColor(severity: AlertSeverity): string {
  switch (severity) {
    case AlertSeverity.CRITICAL:
      return colors.emergency;
    case AlertSeverity.DANGER:
      return colors.danger;
    case AlertSeverity.WARNING:
      return colors.warning;
    case AlertSeverity.INFO:
      return colors.info;
    default:
      return colors.textMuted;
  }
}

function formatTime(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  return date.toLocaleDateString();
}

export default function AlertCard({ alert, onPress, onDismiss }: AlertCardProps) {
  const alertColor = getAlertColor(alert.severity);
  const iconName = getAlertIcon(alert.type);

  return (
    <Pressable
      style={[
        styles.container,
        { borderLeftColor: alertColor },
        alert.acknowledged && styles.acknowledged,
      ]}
      onPress={onPress}
    >
      <View style={[styles.iconContainer, { backgroundColor: alertColor + '20' }]}>
        <Icon name={iconName} size={22} color={alertColor} />
      </View>

      <View style={styles.content}>
        <Text style={styles.message} numberOfLines={2}>
          {alert.message}
        </Text>
        <Text style={styles.time}>{formatTime(alert.timestamp)}</Text>
      </View>

      {onDismiss && !alert.acknowledged && (
        <Pressable style={styles.dismissButton} onPress={onDismiss}>
          <Icon name="close-circle" size={20} color={colors.textMuted} />
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderLeftWidth: 4,
    marginBottom: spacing.sm,
    ...shadows.card,
  },
  acknowledged: {
    opacity: 0.6,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  content: {
    flex: 1,
  },
  message: {
    ...typography.body,
    color: colors.text,
    fontSize: 13,
    lineHeight: 18,
  },
  time: {
    ...typography.caption,
    marginTop: 4,
  },
  dismissButton: {
    padding: spacing.xs,
  },
});
