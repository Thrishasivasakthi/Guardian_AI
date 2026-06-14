import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Card, Button, ProgressBar, Divider } from 'react-native-paper';
import Icon from 'react-native-vector-icons/Ionicons';
import { useSensorContext } from '../context/SensorContext';
import { riskEngine } from '../services/riskEngine';
import { backgroundService } from '../services/backgroundService';
import { RiskScore } from '../types';
import SensorDisplay from '../components/SensorDisplay';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

export default function RiskMonitorScreen() {
  const { sensorData, speed, isTracking } = useSensorContext();
  const [riskScore, setRiskScore] = useState<RiskScore | null>(null);
  const [sessionStats, setSessionStats] = useState({
    distance: 0,
    maxSpeed: 0,
    duration: 0,
    accelerationEvents: 0,
    hardBrakingEvents: 0,
    corneringEvents: 0,
  });

  useEffect(() => {
    const unsubscribe = backgroundService.onEvent((event, data) => {
      if (event === 'riskScoreUpdate') {
        setRiskScore(data as RiskScore);
        setSessionStats(riskEngine.getSessionStats());
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (sensorData) {
      const score = riskEngine.calculateRiskScore(sensorData);
      setRiskScore(score);
      setSessionStats(riskEngine.getSessionStats());
    }
  }, [sensorData]);

  const getRiskBarColor = (score: number): string => {
    if (score <= 25) return colors.riskLow;
    if (score <= 50) return colors.riskMedium;
    if (score <= 75) return colors.riskHigh;
    return colors.riskCritical;
  };

  const getFatigueWarning = (): { text: string; color: string; icon: string } => {
    const minutes = riskEngine.getFatigueDrivingMinutes();
    if (minutes > 120) return { text: 'Extremely fatigued! Take a break.', color: colors.danger, icon: 'alert-circle' };
    if (minutes > 90) return { text: 'Very tired. Consider stopping soon.', color: colors.warning, icon: 'warning' };
    if (minutes > 60) return { text: 'Getting tired. Take regular breaks.', color: colors.warning, icon: 'bed' };
    return { text: `Driving for ${Math.floor(minutes)} minutes`, color: colors.textMuted, icon: 'time' };
  };

  const fatigue = getFatigueWarning();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Risk Monitor</Text>
        <Button
          mode="contained-tonal"
          buttonColor={isTracking ? colors.success + '20' : colors.surface}
          textColor={isTracking ? colors.success : colors.textMuted}
          icon={isTracking ? 'radio-button-on' : 'radio-button-off'}
          compact
          style={styles.statusBadge}
        >
          {isTracking ? 'LIVE' : 'OFF'}
        </Button>
      </View>

      <Card style={[styles.overallCard, shadows.elevated]} mode="contained">
        <Card.Content>
          <Text style={styles.cardTitle}>Overall Risk</Text>
          <View style={styles.riskValueRow}>
            <Text style={[styles.riskValue, { color: getRiskBarColor(riskScore?.overall || 0) }]}>
              {riskScore?.overall || 0}
            </Text>
            <Text style={styles.riskMax}>/100</Text>
          </View>
          <ProgressBar
            progress={(riskScore?.overall || 0) / 100}
            color={getRiskBarColor(riskScore?.overall || 0)}
            style={styles.riskBar}
          />
        </Card.Content>
      </Card>

      <SensorDisplay
        accelerometer={sensorData?.accelerometer || null}
        gyroscope={sensorData?.gyroscope || null}
        speed={speed}
      />

      <Card style={[styles.breakdownCard, shadows.card]} mode="contained">
        <Card.Content>
          <Text style={styles.cardTitle}>Risk Factors</Text>
          <View style={styles.factorList}>
            <RiskFactorItem label="Speed" value={riskScore?.speed || 0} icon="speedometer" color={colors.primary} />
            <RiskFactorItem label="Acceleration" value={riskScore?.acceleration || 0} icon="trending-up" color={colors.sensorAccel} />
            <RiskFactorItem label="Cornering" value={riskScore?.cornering || 0} icon="swap-horizontal" color={colors.sensorGyro} />
            <RiskFactorItem label="Time of Day" value={riskScore?.timeOfDay || 0} icon="moon" color={colors.warning} />
            <RiskFactorItem label="Fatigue" value={riskScore?.fatigue || 0} icon="bed" color={colors.danger} />
            <RiskFactorItem label="Phone Usage" value={riskScore?.phoneUsage || 0} icon="phone-portrait" color={colors.info} />
          </View>
        </Card.Content>
      </Card>

      <Card style={[styles.fatigueCard, shadows.card]} mode="contained">
        <Card.Content style={styles.fatigueContent}>
          <Icon name={fatigue.icon} size={24} color={fatigue.color} />
          <View style={styles.fatigueTextContainer}>
            <Text style={[styles.fatigueText, { color: fatigue.color }]}>{fatigue.text}</Text>
            <Text style={styles.fatigueTip}>Take a 15-min break every 2 hours</Text>
          </View>
        </Card.Content>
      </Card>

      <Card style={[styles.sessionCard, shadows.card]} mode="contained">
        <Card.Content>
          <Text style={styles.cardTitle}>Session Stats</Text>
          <View style={styles.sessionGrid}>
            <SessionStatItem label="Duration" value={`${Math.floor(sessionStats.duration)}m`} icon="time" />
            <SessionStatItem label="Distance" value={`${(sessionStats.distance / 1000).toFixed(1)}km`} icon="map" />
            <SessionStatItem label="Max Speed" value={`${sessionStats.maxSpeed.toFixed(0)}km/h`} icon="speedometer" />
            <SessionStatItem label="Hard Braking" value={`${sessionStats.hardBrakingEvents}`} icon="car" />
          </View>
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

function RiskFactorItem({ label, value, icon, color }: { label: string; value: number; icon: string; color: string }) {
  const barColor = value <= 25 ? colors.riskLow : value <= 50 ? colors.riskMedium : value <= 75 ? colors.riskHigh : colors.riskCritical;
  return (
    <View style={factorStyles.container}>
      <View style={factorStyles.labelRow}>
        <Icon name={icon} size={14} color={color} />
        <Text style={factorStyles.label}>{label}</Text>
        <Text style={[factorStyles.value, { color: barColor }]}>{value}</Text>
      </View>
      <ProgressBar progress={value / 100} color={barColor} style={factorStyles.bar} />
    </View>
  );
}

function SessionStatItem({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <View style={sessionStyles.item}>
      <Icon name={icon} size={18} color={colors.textMuted} />
      <Text style={sessionStyles.value}>{value}</Text>
      <Text style={sessionStyles.label}>{label}</Text>
    </View>
  );
}

const factorStyles = StyleSheet.create({
  container: { marginBottom: spacing.md },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 4 },
  label: { ...typography.body, flex: 1, fontSize: 13 },
  value: { ...typography.caption, fontWeight: '700' },
  bar: { height: 6, borderRadius: 3 },
});

const sessionStyles = StyleSheet.create({
  item: { flex: 1, alignItems: 'center', gap: 4 },
  value: { ...typography.h3, fontSize: 16 },
  label: { ...typography.caption, fontSize: 10 },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl * 2, gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.xxxl },
  title: { ...typography.h1 },
  statusBadge: { borderRadius: borderRadius.round },
  overallCard: { backgroundColor: colors.surface },
  cardTitle: { ...typography.h3, marginBottom: spacing.md },
  riskValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs },
  riskValue: { fontSize: 48, fontWeight: '700' },
  riskMax: { ...typography.body, fontSize: 18 },
  riskBar: { height: 10, borderRadius: 5, marginTop: spacing.sm },
  breakdownCard: { backgroundColor: colors.surface },
  factorList: { gap: spacing.sm },
  fatigueCard: { backgroundColor: colors.surface },
  fatigueContent: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  fatigueTextContainer: { flex: 1 },
  fatigueText: { ...typography.body, fontWeight: '600' },
  fatigueTip: { ...typography.caption, marginTop: 2 },
  sessionCard: { backgroundColor: colors.surface },
  sessionGrid: { flexDirection: 'row', gap: spacing.sm },
});
