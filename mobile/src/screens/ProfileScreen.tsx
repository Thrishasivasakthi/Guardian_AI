import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Card, Button, Avatar, List, Divider, Switch } from 'react-native-paper';
import Icon from 'react-native-vector-icons/Ionicons';
import { useAuth } from '../context/AuthContext';
import { useSensorContext } from '../context/SensorContext';
import { apiService } from '../services/api';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

export default function ProfileScreen({ navigation }: any) {
  const { user, logout, refreshUser } = useAuth();
  const { isTracking } = useSensorContext();
  const [stats, setStats] = useState({
    totalTrips: 0,
    totalDistance: 0,
    averageRisk: 0,
    safeDrivingScore: 0,
    crashEvents: 0,
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await apiService.getDashboardStats();
      if (response.success) setStats(response.data);
    } catch (error) {
      console.warn('Failed to load stats:', error);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
      </View>

      <Card style={[styles.profileCard, shadows.elevated]} mode="contained">
        <Card.Content style={styles.profileContent}>
          <Avatar.Text
            size={80}
            label={`${user?.firstName?.charAt(0) || ''}${user?.lastName?.charAt(0) || ''}`}
            style={styles.avatar}
            labelStyle={styles.avatarLabel}
          />
          <Text style={styles.userName}>{user?.firstName} {user?.lastName}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
          <Text style={styles.userPhone}>{user?.phone}</Text>

          <View style={styles.badges}>
            <View style={[styles.badge, { backgroundColor: colors.success + '20' }]}>
              <Icon name="shield-checkmark" size={14} color={colors.success} />
              <Text style={[styles.badgeText, { color: colors.success }]}>Verified</Text>
            </View>
            {isTracking && (
              <View style={[styles.badge, { backgroundColor: colors.primary + '20' }]}>
                <Icon name="radio-button-on" size={14} color={colors.primary} />
                <Text style={[styles.badgeText, { color: colors.primary }]}>Active</Text>
              </View>
            )}
          </View>
        </Card.Content>
      </Card>

      <Card style={[styles.statsCard, shadows.card]} mode="contained">
        <Card.Content>
          <Text style={styles.cardTitle}>Driving Stats</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.safeDrivingScore}</Text>
              <Text style={styles.statLabel}>Safety Score</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.totalTrips}</Text>
              <Text style={styles.statLabel}>Total Trips</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{(stats.totalDistance / 1000).toFixed(1)}</Text>
              <Text style={styles.statLabel}>km Driven</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.crashEvents}</Text>
              <Text style={styles.statLabel}>Incidents</Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      <Card style={[styles.menuCard, shadows.card]} mode="contained">
        <List.Item
          title="Emergency Contacts"
          description="Manage your emergency contacts"
          left={(props) => <List.Icon {...props} icon="people" color={colors.primary} />}
          right={(props) => <List.Icon {...props} icon="chevron-forward" />}
          onPress={() => navigation.navigate('Settings')}
          style={styles.menuItem}
        />
        <Divider style={styles.divider} />
        <List.Item
          title="Crash History"
          description="View past incidents"
          left={(props) => <List.Icon {...props} icon="car-crash" color={colors.warning} />}
          right={(props) => <List.Icon {...props} icon="chevron-forward" />}
          onPress={() => navigation.navigate('CrashHistory')}
          style={styles.menuItem}
        />
        <Divider style={styles.divider} />
        <List.Item
          title="Insurance Reports"
          description="Manage insurance claims"
          left={(props) => <List.Icon {...props} icon="document-text" color={colors.info} />}
          right={(props) => <List.Icon {...props} icon="chevron-forward" />}
          onPress={() => navigation.navigate('Insurance')}
          style={styles.menuItem}
        />
        <Divider style={styles.divider} />
        <List.Item
          title="Settings"
          description="App preferences and configuration"
          left={(props) => <List.Icon {...props} icon="settings" color={colors.textMuted} />}
          right={(props) => <List.Icon {...props} icon="chevron-forward" />}
          onPress={() => navigation.navigate('Settings')}
          style={styles.menuItem}
        />
      </Card>

      <Card style={[styles.aboutCard, shadows.card]} mode="contained">
        <Card.Content>
          <Text style={styles.cardTitle}>About Guardian AI</Text>
          <Text style={styles.version}>Version 1.0.0</Text>
          <Text style={styles.aboutText}>
            Guardian AI uses advanced sensor fusion, machine learning, and real-time communication
            to protect you on the road. Our AI-powered platform detects accidents, assesses risk,
            and connects you with emergency services when you need it most.
          </Text>
        </Card.Content>
      </Card>

      <Button
        mode="outlined"
        onPress={handleLogout}
        icon="log-out"
        style={styles.logoutButton}
        textColor={colors.danger}
        labelStyle={styles.logoutLabel}
      >
        Sign Out
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl * 2, gap: spacing.md },
  header: { marginTop: spacing.xxxl },
  title: { ...typography.h1 },

  profileCard: { backgroundColor: colors.surface },
  profileContent: { alignItems: 'center', paddingVertical: spacing.xl },
  avatar: { backgroundColor: colors.primary },
  avatarLabel: { fontSize: 32, fontWeight: '700' },
  userName: { ...typography.h2, marginTop: spacing.md },
  userEmail: { ...typography.body, marginTop: spacing.xs },
  userPhone: { ...typography.caption, marginTop: 2 },
  badges: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  badge: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: borderRadius.round },
  badgeText: { ...typography.caption, fontWeight: '600', fontSize: 11 },

  statsCard: { backgroundColor: colors.surface },
  cardTitle: { ...typography.h3, marginBottom: spacing.md },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  statItem: { width: '45%', alignItems: 'center', padding: spacing.md, backgroundColor: colors.surfaceLight, borderRadius: borderRadius.md },
  statValue: { ...typography.h1, fontSize: 24 },
  statLabel: { ...typography.caption, marginTop: 4 },

  menuCard: { backgroundColor: colors.surface },
  menuItem: { paddingVertical: spacing.xs },
  divider: { backgroundColor: colors.border, marginLeft: 56 },

  aboutCard: { backgroundColor: colors.surface },
  version: { ...typography.caption, marginBottom: spacing.sm },
  aboutText: { ...typography.body, lineHeight: 20, color: colors.textSecondary },

  logoutButton: { borderRadius: borderRadius.md, borderColor: colors.danger + '40', marginTop: spacing.md },
  logoutLabel: { color: colors.danger },
});
