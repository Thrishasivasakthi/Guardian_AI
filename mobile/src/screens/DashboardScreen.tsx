import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, Alert } from 'react-native';
import { Text, Card, Button, Chip, Divider } from 'react-native-paper';
import Icon from 'react-native-vector-icons/Ionicons';
import { useAuth } from '../context/AuthContext';
import { useSensorContext } from '../context/SensorContext';
import { useEmergency } from '../context/EmergencyContext';
import { backgroundService } from '../services/backgroundService';
import { apiService } from '../services/api';
import { RiskScore, Alert as AlertType, AlertSeverity } from '../types';
import RiskGauge from '../components/RiskGauge';
import EmergencyButton from '../components/EmergencyButton';
import MapComponent from '../components/MapComponent';
import AlertCard from '../components/AlertCard';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

export default function DashboardScreen({ navigation }: any) {
  const { user } = useAuth();
  const { location, speed, isTracking, startTracking, stopTracking } = useSensorContext();
  const emergency = useEmergency();

  const [riskScore, setRiskScore] = useState<RiskScore | null>(null);
  const [alerts, setAlerts] = useState<AlertType[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalTrips: 0,
    totalDistance: 0,
    averageRisk: 0,
    safeDrivingScore: 0,
  });

  useEffect(() => {
    loadDashboardData();
    const unsubscribe = backgroundService.onEvent((event, data) => {
      if (event === 'riskScoreUpdate') {
        setRiskScore(data as RiskScore);
      }
      if (event === 'highRisk') {
        Alert.alert('High Risk Detected', 'Your driving risk level is elevated. Please drive carefully.');
      }
    });
    return () => unsubscribe();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [alertsRes, statsRes] = await Promise.all([
        apiService.getAlerts(),
        apiService.getDashboardStats(),
      ]);
      if (alertsRes.success) setAlerts(alertsRes.data.slice(0, 5));
      if (statsRes.success) setStats(statsRes.data);
    } catch (error) {
      console.warn('Failed to load dashboard data:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  }, []);

  const toggleMonitoring = async () => {
    if (isMonitoring) {
      await backgroundService.stop();
      await stopTracking();
      setIsMonitoring(false);
    } else {
      await startTracking();
      await backgroundService.start();
      setIsMonitoring(true);
    }
  };

  const handleEmergencyPress = () => {
    if (emergency.isActive) {
      navigation.navigate('Emergency');
      return;
    }
    Alert.alert(
      'Emergency SOS',
      'This will alert your emergency contacts and share your location. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Trigger Emergency',
          style: 'destructive',
          onPress: async () => {
            try {
              const loc = location || await useSensorContext().getCurrentLocation();
              await emergency.triggerEmergency({
                latitude: loc.latitude,
                longitude: loc.longitude,
                speed: speed * 3.6,
              });
              navigation.navigate('Emergency');
            } catch (error) {
              Alert.alert('Error', 'Failed to trigger emergency. Please try again.');
            }
          },
        },
      ]
    );
  };

  const currentSpeed = (speed * 3.6).toFixed(0);
  const unacknowledgedAlerts = alerts.filter((a) => !a.acknowledged);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.firstName || 'Driver'}</Text>
          <Text style={styles.date}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
        </View>
        <Button
          mode="contained-tonal"
          onPress={() => navigation.navigate('Settings')}
          icon="settings-outline"
          style={styles.settingsButton}
          labelStyle={styles.settingsLabel}
          buttonColor={colors.surface}
        >
          Settings
        </Button>
      </View>

      <View style={styles.riskSection}>
        <RiskGauge score={riskScore?.overall || 0} size={180} />
        <Text style={styles.riskSubtext}>
          {isMonitoring ? 'Live monitoring active' : 'Monitoring paused'}
        </Text>
      </View>

      <View style={styles.statsRow}>
        <Card style={[styles.statCard, shadows.card]} mode="contained">
          <Card.Content style={styles.statContent}>
            <Icon name="speedometer" size={24} color={colors.primary} />
            <Text style={styles.statValue}>{currentSpeed}</Text>
            <Text style={styles.statLabel}>km/h</Text>
          </Card.Content>
        </Card>

        <Card style={[styles.statCard, shadows.card]} mode="contained">
          <Card.Content style={styles.statContent}>
            <Icon name="shield-checkmark" size={24} color={colors.secondary} />
            <Text style={styles.statValue}>{stats.safeDrivingScore || 0}</Text>
            <Text style={styles.statLabel}>Safety Score</Text>
          </Card.Content>
        </Card>

        <Card style={[styles.statCard, shadows.card]} mode="contained">
          <Card.Content style={styles.statContent}>
            <Icon name="analytics" size={24} color={colors.warning} />
            <Text style={styles.statValue}>{stats.totalTrips}</Text>
            <Text style={styles.statLabel}>Total Trips</Text>
          </Card.Content>
        </Card>
      </View>

      <View style={styles.emergencySection}>
        <EmergencyButton
          onPress={handleEmergencyPress}
          isActive={emergency.isActive}
          size={100}
        />
        <Text style={styles.emergencyLabel}>
          {emergency.isActive ? 'Emergency Active' : 'Press for Emergency SOS'}
        </Text>
      </View>

      <View style={styles.monitoringSection}>
        <Button
          mode={isMonitoring ? 'outlined' : 'contained'}
          onPress={toggleMonitoring}
          icon={isMonitoring ? 'pause' : 'play'}
          buttonColor={isMonitoring ? undefined : colors.secondary}
          textColor={isMonitoring ? colors.primary : colors.text}
          style={styles.monitorButton}
          contentStyle={styles.monitorButtonContent}
          labelStyle={styles.monitorButtonLabel}
        >
          {isMonitoring ? 'Stop Monitoring' : 'Start Monitoring'}
        </Button>
        <Chip
          icon={isMonitoring ? 'check-circle' : 'pause-circle'}
          style={[styles.statusChip, { backgroundColor: isMonitoring ? colors.success + '20' : colors.surfaceLight }]}
          textStyle={{ color: isMonitoring ? colors.success : colors.textMuted, fontSize: 11 }}
        >
          {isMonitoring ? 'Active' : 'Paused'}
        </Chip>
      </View>

      <View style={styles.mapSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Current Location</Text>
          <Icon name="locate" size={18} color={colors.primary} />
        </View>
        <MapComponent location={location} height={160} />
      </View>

      <View style={styles.alertsSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Alerts</Text>
          {unacknowledgedAlerts.length > 0 && (
            <Chip style={styles.alertCountChip} textStyle={styles.alertCountText}>
              {unacknowledgedAlerts.length}
            </Chip>
          )}
        </View>
        {alerts.length > 0 ? (
          alerts.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              onPress={() => apiService.acknowledgeAlert(alert.id)}
              onDismiss={() => apiService.acknowledgeAlert(alert.id)}
            />
          ))
        ) : (
          <Card style={styles.emptyCard} mode="contained">
            <Card.Content style={styles.emptyContent}>
              <Icon name="checkmark-circle" size={32} color={colors.success} />
              <Text style={styles.emptyText}>No recent alerts</Text>
              <Text style={styles.emptySubtext}>Drive safely!</Text>
            </Card.Content>
          </Card>
        )}
      </View>

      <View style={styles.quickActions}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          <Button
            mode="contained-tonal"
            onPress={() => navigation.navigate('CrashHistory')}
            icon="car-crash"
            style={styles.actionButton}
            labelStyle={styles.actionLabel}
            buttonColor={colors.surface}
          >
            Crash History
          </Button>
          <Button
            mode="contained-tonal"
            onPress={() => navigation.navigate('Insurance')}
            icon="document-text"
            style={styles.actionButton}
            labelStyle={styles.actionLabel}
            buttonColor={colors.surface}
          >
            Insurance
          </Button>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl * 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xl,
    marginTop: spacing.xxxl,
  },
  greeting: {
    ...typography.h2,
  },
  date: {
    ...typography.body,
    marginTop: 2,
  },
  settingsButton: {
    borderRadius: borderRadius.md,
  },
  settingsLabel: {
    fontSize: 12,
  },
  riskSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    ...shadows.card,
  },
  riskSubtext: {
    ...typography.caption,
    marginTop: spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  statContent: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  statValue: {
    ...typography.h2,
    marginTop: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
    marginTop: 2,
  },
  emergencySection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    padding: spacing.xl,
    backgroundColor: colors.emergency + '08',
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.emergency + '20',
  },
  emergencyLabel: {
    ...typography.caption,
    marginTop: spacing.md,
    color: colors.emergency,
  },
  monitoringSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  monitorButton: {
    flex: 1,
    borderRadius: borderRadius.md,
  },
  monitorButtonContent: {
    height: 48,
  },
  monitorButtonLabel: {
    ...typography.button,
  },
  statusChip: {
    borderRadius: borderRadius.round,
  },
  mapSection: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
  },
  alertCountChip: {
    backgroundColor: colors.danger,
    height: 24,
    borderRadius: 12,
  },
  alertCountText: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  alertsSection: {
    marginBottom: spacing.xl,
  },
  emptyCard: {
    backgroundColor: colors.surface,
  },
  emptyContent: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  emptySubtext: {
    ...typography.caption,
    marginTop: spacing.xs,
  },
  quickActions: {
    marginBottom: spacing.xl,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  actionButton: {
    flex: 1,
    borderRadius: borderRadius.md,
  },
  actionLabel: {
    fontSize: 12,
  },
});
