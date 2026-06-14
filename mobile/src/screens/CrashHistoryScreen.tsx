import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Text, Card, Button, Chip, Divider } from 'react-native-paper';
import Icon from 'react-native-vector-icons/Ionicons';
import { apiService } from '../services/api';
import { CrashEvent, CrashSeverity, CrashEventStatus } from '../types';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

function getSeverityColor(severity: CrashSeverity): string {
  switch (severity) {
    case CrashSeverity.CRITICAL: return colors.emergency;
    case CrashSeverity.HIGH: return colors.danger;
    case CrashSeverity.MODERATE: return colors.warning;
    case CrashSeverity.LOW: return colors.success;
    default: return colors.textMuted;
  }
}

function getStatusColor(status: CrashEventStatus): string {
  switch (status) {
    case CrashEventStatus.REPORTED: return colors.success;
    case CrashEventStatus.CONFIRMED: return colors.warning;
    case CrashEventStatus.DETECTED: return colors.info;
    default: return colors.textMuted;
  }
}

function formatDate(timestamp: string): string {
  return new Date(timestamp).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function CrashHistoryScreen({ navigation }: any) {
  const [crashes, setCrashes] = useState<CrashEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadCrashEvents();
  }, []);

  const loadCrashEvents = async () => {
    try {
      const response = await apiService.getCrashEvents();
      if (response.success) setCrashes(response.data);
    } catch (error) {
      console.warn('Failed to load crash events:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCrashEvents();
  };

  const renderCrashItem = ({ item }: { item: CrashEvent }) => (
    <Card style={[styles.crashCard, shadows.card]} mode="contained">
      <Card.Content>
        <View style={styles.crashHeader}>
          <View style={styles.crashIconContainer}>
            <Icon name="car-crash" size={28} color={getSeverityColor(item.severity)} />
          </View>
          <View style={styles.crashInfo}>
            <Text style={styles.crashDate}>{formatDate(item.timestamp)}</Text>
            <Text style={styles.crashLocation}>
              {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
            </Text>
          </View>
          <Chip
            style={[styles.severityChip, { backgroundColor: getSeverityColor(item.severity) + '20' }]}
            textStyle={{ color: getSeverityColor(item.severity), fontSize: 11, fontWeight: '600' }}
          >
            {item.severity.toUpperCase()}
          </Chip>
        </View>

        <Divider style={styles.divider} />

        <View style={styles.crashDetails}>
          <View style={styles.detailItem}>
            <Icon name="speedometer" size={16} color={colors.textMuted} />
            <Text style={styles.detailText}>{(item.speed * 3.6).toFixed(0)} km/h</Text>
          </View>
          <View style={styles.detailItem}>
            <Icon name="flash" size={16} color={colors.textMuted} />
            <Text style={styles.detailText}>{item.impactForce.toFixed(1)}g</Text>
          </View>
          <Chip
            style={[styles.statusChip, { backgroundColor: getStatusColor(item.status) + '20' }]}
            textStyle={{ color: getStatusColor(item.status), fontSize: 10 }}
          >
            {item.status.replace('_', ' ').toUpperCase()}
          </Chip>
        </View>

        {item.aiSummary && (
          <View style={styles.aiSummaryContainer}>
            <Icon name="sparkles" size={14} color={colors.primary} />
            <Text style={styles.aiSummary} numberOfLines={3}>{item.aiSummary}</Text>
          </View>
        )}

        <View style={styles.actions}>
          <Button mode="text" compact onPress={() => navigation.navigate('Witness', { crashEventId: item.id })} icon="mic">
            Add Statement
          </Button>
          {item.witnessStatements.length > 0 && (
            <Chip icon="document-text" compact style={styles.statementChip}>
              {item.witnessStatements.length} statements
            </Chip>
          )}
        </View>
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Button mode="text" onPress={() => navigation.goBack()} icon="arrow-left" labelStyle={styles.backLabel} textColor={colors.textSecondary}>Back</Button>
        <Text style={styles.title}>Crash History</Text>
      </View>

      <FlatList
        data={crashes}
        renderItem={renderCrashItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="checkmark-circle" size={64} color={colors.success} />
            <Text style={styles.emptyTitle}>No Crash Events</Text>
            <Text style={styles.emptySubtext}>Your driving history is clean!</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.xxxl, paddingBottom: spacing.md },
  backLabel: { fontSize: 14 },
  title: { ...typography.h1, marginTop: spacing.sm },
  list: { padding: spacing.lg, paddingBottom: spacing.xxxl * 2 },
  crashCard: { backgroundColor: colors.surface, marginBottom: spacing.md },
  crashHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  crashIconContainer: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surfaceLight, alignItems: 'center', justifyContent: 'center' },
  crashInfo: { flex: 1 },
  crashDate: { ...typography.body, color: colors.text, fontWeight: '600' },
  crashLocation: { ...typography.caption, marginTop: 2 },
  severityChip: { borderRadius: borderRadius.round },
  divider: { marginVertical: spacing.md, backgroundColor: colors.border },
  crashDetails: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  detailText: { ...typography.body, fontSize: 13 },
  statusChip: { borderRadius: borderRadius.round, marginLeft: 'auto' },
  aiSummaryContainer: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, padding: spacing.md, backgroundColor: colors.surfaceLight, borderRadius: borderRadius.sm },
  aiSummary: { ...typography.body, flex: 1, fontSize: 12, color: colors.textSecondary },
  actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md },
  statementChip: { backgroundColor: colors.primary + '20' },
  emptyContainer: { alignItems: 'center', paddingVertical: spacing.xxxl * 2 },
  emptyTitle: { ...typography.h2, marginTop: spacing.md },
  emptySubtext: { ...typography.body, marginTop: spacing.sm },
});
