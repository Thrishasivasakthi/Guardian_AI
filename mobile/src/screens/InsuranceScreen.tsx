import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, Alert } from 'react-native';
import { Text, Card, Button, Chip, Divider, TextInput, Modal, Portal } from 'react-native-paper';
import Icon from 'react-native-vector-icons/Ionicons';
import { apiService } from '../services/api';
import { InsuranceReport, ReportStatus } from '../types';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

function getStatusColor(status: ReportStatus): string {
  switch (status) {
    case ReportStatus.COMPLETED: return colors.success;
    case ReportStatus.SUBMITTED: return colors.info;
    case ReportStatus.PROCESSING: return colors.warning;
    case ReportStatus.REJECTED: return colors.danger;
    default: return colors.textMuted;
  }
}

function getStatusIcon(status: ReportStatus): string {
  switch (status) {
    case ReportStatus.COMPLETED: return 'checkmark-circle';
    case ReportStatus.SUBMITTED: return 'send';
    case ReportStatus.PROCESSING: return 'sync';
    case ReportStatus.REJECTED: return 'close-circle';
    default: return 'document';
  }
}

function formatDate(timestamp: string): string {
  return new Date(timestamp).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function InsuranceScreen({ navigation }: any) {
  const [reports, setReports] = useState<InsuranceReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [provider, setProvider] = useState('');
  const [policyNumber, setPolicyNumber] = useState('');

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const response = await apiService.getInsuranceReports();
      if (response.success) setReports(response.data);
    } catch (error) {
      console.warn('Failed to load insurance reports:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadReports();
  };

  const renderReportItem = ({ item }: { item: InsuranceReport }) => (
    <Card style={[styles.reportCard, shadows.card]} mode="contained">
      <Card.Content>
        <View style={styles.reportHeader}>
          <View style={styles.reportIconContainer}>
            <Icon name="document-text" size={28} color={colors.primary} />
          </View>
          <View style={styles.reportInfo}>
            <Text style={styles.reportProvider}>{item.insuranceProvider}</Text>
            <Text style={styles.reportPolicy}>Policy: {item.policyNumber}</Text>
          </View>
          <Chip
            icon={getStatusIcon(item.status)}
            style={[styles.statusChip, { backgroundColor: getStatusColor(item.status) + '20' }]}
            textStyle={{ color: getStatusColor(item.status), fontSize: 10, fontWeight: '600' }}
          >
            {item.status.toUpperCase()}
          </Chip>
        </View>

        <Divider style={styles.divider} />

        <View style={styles.reportDetails}>
          <View style={styles.detailItem}>
            <Icon name="calendar" size={14} color={colors.textMuted} />
            <Text style={styles.detailText}>Submitted: {formatDate(item.submittedAt)}</Text>
          </View>
          {item.claimNumber && (
            <View style={styles.detailItem}>
              <Icon name="hash" size={14} color={colors.textMuted} />
              <Text style={styles.detailText}>Claim: {item.claimNumber}</Text>
            </View>
          )}
        </View>

        {item.status === ReportStatus.COMPLETED && (
          <View style={styles.completedBadge}>
            <Icon name="checkmark-done-circle" size={16} color={colors.success} />
            <Text style={styles.completedText}>Report processed successfully</Text>
          </View>
        )}
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Button mode="text" onPress={() => navigation.goBack()} icon="arrow-left" labelStyle={styles.backLabel} textColor={colors.textSecondary}>Back</Button>
        <Text style={styles.title}>Insurance Reports</Text>
        <Button mode="contained" onPress={() => setModalVisible(true)} icon="add" buttonColor={colors.primary} style={styles.addButton} labelStyle={styles.addButtonLabel} compact>
          New Report
        </Button>
      </View>

      <FlatList
        data={reports}
        renderItem={renderReportItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="shield-checkmark-outline" size={64} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>No Insurance Reports</Text>
            <Text style={styles.emptySubtext}>Submit a report after a crash event</Text>
          </View>
        }
      />

      <Portal>
        <Modal visible={modalVisible} onDismiss={() => setModalVisible(false)} contentContainerStyle={styles.modal}>
          <Text style={styles.modalTitle}>New Insurance Report</Text>
          <TextInput label="Insurance Provider" value={provider} onChangeText={setProvider} mode="outlined" outlineColor={colors.border} activeOutlineColor={colors.primary} style={styles.modalInput} textColor={colors.text} theme={{ colors: { background: colors.surface, placeholder: colors.textMuted } }} />
          <TextInput label="Policy Number" value={policyNumber} onChangeText={setPolicyNumber} mode="outlined" outlineColor={colors.border} activeOutlineColor={colors.primary} style={styles.modalInput} textColor={colors.text} theme={{ colors: { background: colors.surface, placeholder: colors.textMuted } }} />
          <View style={styles.modalActions}>
            <Button mode="text" onPress={() => setModalVisible(false)} textColor={colors.textSecondary}>Cancel</Button>
            <Button
              mode="contained"
              onPress={async () => {
                if (!provider || !policyNumber) {
                  Alert.alert('Error', 'Please fill in all fields');
                  return;
                }
                try {
                  await apiService.createInsuranceReport({
                    crashEventId: '',
                    insuranceProvider: provider,
                    policyNumber,
                  });
                  setModalVisible(false);
                  setProvider('');
                  setPolicyNumber('');
                  loadReports();
                } catch (error) {
                  Alert.alert('Error', 'Failed to create report');
                }
              }}
              buttonColor={colors.primary}
            >
              Create Report
            </Button>
          </View>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.xxxl, paddingBottom: spacing.md, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  backLabel: { fontSize: 14 },
  title: { ...typography.h1, flex: 1, marginTop: spacing.sm },
  addButton: { borderRadius: borderRadius.md, marginTop: spacing.sm },
  addButtonLabel: { fontSize: 12 },
  list: { padding: spacing.lg, paddingBottom: spacing.xxxl * 2 },
  reportCard: { backgroundColor: colors.surface, marginBottom: spacing.md },
  reportHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  reportIconContainer: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary + '15', alignItems: 'center', justifyContent: 'center' },
  reportInfo: { flex: 1 },
  reportProvider: { ...typography.body, color: colors.text, fontWeight: '600' },
  reportPolicy: { ...typography.caption, marginTop: 2 },
  statusChip: { borderRadius: borderRadius.round },
  divider: { marginVertical: spacing.md, backgroundColor: colors.border },
  reportDetails: { gap: spacing.sm },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  detailText: { ...typography.body, fontSize: 13 },
  completedBadge: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.md, padding: spacing.sm, backgroundColor: colors.success + '10', borderRadius: borderRadius.sm },
  completedText: { ...typography.caption, color: colors.success },
  emptyContainer: { alignItems: 'center', paddingVertical: spacing.xxxl * 2 },
  emptyTitle: { ...typography.h2, marginTop: spacing.md },
  emptySubtext: { ...typography.body, marginTop: spacing.sm },
  modal: { backgroundColor: colors.surface, padding: spacing.xl, margin: spacing.xl, borderRadius: borderRadius.lg },
  modalTitle: { ...typography.h2, marginBottom: spacing.xl },
  modalInput: { marginBottom: spacing.md },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.md },
});
