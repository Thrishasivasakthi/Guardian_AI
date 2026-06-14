import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Card, Button, Switch, Divider, List, Avatar } from 'react-native-paper';
import Icon from 'react-native-vector-icons/Ionicons';
import { useEmergency } from '../context/EmergencyContext';
import { useSensorContext } from '../context/SensorContext';
import { apiService } from '../services/api';
import { User } from '../types';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

export default function EmergencyScreen() {
  const emergency = useEmergency();
  const { location, speed } = useSensorContext();
  const [user, setUser] = useState<User | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    loadUserData();
    if (emergency.isActive && emergency.startedAt) {
      const timer = setInterval(() => {
        const elapsed = Math.floor((Date.now() - new Date(emergency.startedAt!).getTime()) / 1000);
        setElapsedTime(elapsed);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [emergency.isActive, emergency.startedAt]);

  const loadUserData = async () => {
    try {
      const response = await apiService.getProfile();
      if (response.success) setUser(response.data);
    } catch (error) {
      console.warn('Failed to load user data:', error);
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Emergency',
      'Are you sure you want to cancel this emergency alert? Your contacts will be notified that it was cancelled.',
      [
        { text: 'Keep Active', style: 'cancel' },
        {
          text: 'Cancel Emergency',
          style: 'destructive',
          onPress: () => emergency.cancelEmergency(),
        },
      ]
    );
  };

  const handleConfirm = () => {
    Alert.alert(
      'Confirm Emergency',
      'This will immediately notify all your emergency contacts with your location.',
      [
        { text: 'Go Back', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'destructive',
          onPress: () => emergency.confirmEmergency(),
        },
      ]
    );
  };

  const handleCallEmergency = () => {
    Alert.alert('Emergency Services', 'Calling 911...', [{ text: 'OK' }]);
  };

  if (!emergency.isActive) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Emergency</Text>
        </View>

        <Card style={[styles.inactiveCard, shadows.elevated]} mode="contained">
          <Card.Content style={styles.inactiveContent}>
            <View style={styles.inactiveIconContainer}>
              <Icon name="shield-checkmark" size={64} color={colors.success} />
            </View>
            <Text style={styles.inactiveTitle}>No Active Emergency</Text>
            <Text style={styles.inactiveSubtext}>
              You are safe. In case of emergency, use the SOS button on the dashboard.
            </Text>
          </Card.Content>
        </Card>

        <Card style={[styles.infoCard, shadows.card]} mode="contained">
          <Card.Content>
            <Text style={styles.cardTitle}>Emergency Contacts</Text>
            {user?.emergencyContacts && user.emergencyContacts.length > 0 ? (
              user.emergencyContacts.map((contact) => (
                <List.Item
                  key={contact.id}
                  title={contact.name}
                  description={`${contact.relationship} - ${contact.phone}`}
                  left={(props) => <Avatar.Text {...props} size={40} label={contact.name.charAt(0)} style={{ backgroundColor: colors.primary }} />}
                  right={() => <Button mode="text" compact icon="phone" textColor={colors.success}>Call</Button>}
                  style={styles.contactItem}
                />
              ))
            ) : (
              <Text style={styles.noContacts}>No emergency contacts added. Add contacts in Settings.</Text>
            )}
          </Card.Content>
        </Card>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.emergency }]}>EMERGENCY ACTIVE</Text>
      </View>

      <Card style={[styles.activeCard, { borderColor: colors.emergency }]} mode="contained">
        <Card.Content style={styles.activeContent}>
          <View style={styles.activeIconPulse}>
            <Icon name="warning" size={48} color={colors.emergency} />
          </View>
          <Text style={styles.activeTimer}>{formatTime(elapsedTime)}</Text>
          <Text style={styles.activeStatus}>
            {emergency.contactsNotified ? 'Contacts notified' : `Alerting in ${emergency.countdown}s...`}
          </Text>
          {!emergency.contactsNotified && (
            <View style={styles.countdownBar}>
              <View style={[styles.countdownFill, { width: `${((10 - emergency.countdown) / 10) * 100}%` }]} />
            </View>
          )}
        </Card.Content>
      </Card>

      {emergency.countdown > 0 && !emergency.contactsNotified && (
        <Button
          mode="contained"
          onPress={handleConfirm}
          buttonColor={colors.danger}
          style={styles.confirmButton}
          labelStyle={styles.confirmButtonLabel}
          icon="checkmark-circle"
        >
          Confirm Emergency Now
        </Button>
      )}

      <Button
        mode="outlined"
        onPress={handleCancel}
        style={styles.cancelButton}
        labelStyle={styles.cancelButtonLabel}
        textColor={colors.textSecondary}
        icon="close-circle"
      >
        Cancel Emergency
      </Button>

      <Card style={[styles.locationCard, shadows.card]} mode="contained">
        <Card.Content>
          <View style={styles.locationHeader}>
            <Icon name="location" size={20} color={colors.primary} />
            <Text style={styles.cardTitle}>Live Location</Text>
            <Switch
              value={emergency.locationSharingEnabled}
              onValueChange={() => emergency.toggleLocationSharing()}
              color={colors.primary}
            />
          </View>
          {location && (
            <View style={styles.locationInfo}>
              <Text style={styles.locationCoords}>
                {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
              </Text>
              <Text style={styles.locationSpeed}>
                Speed: {(speed * 3.6).toFixed(0)} km/h
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>

      <Card style={[styles.contactsCard, shadows.card]} mode="contained">
        <Card.Content>
          <Text style={styles.cardTitle}>Emergency Contacts</Text>
          {user?.emergencyContacts?.map((contact) => (
            <List.Item
              key={contact.id}
              title={contact.name}
              description={`${contact.relationship} - ${contact.phone}`}
              left={(props) => (
                <Avatar.Text
                  {...props}
                  size={40}
                  label={contact.name.charAt(0)}
                  style={{ backgroundColor: emergency.contactsNotified ? colors.success : colors.surfaceLight }}
                />
              )}
              right={() => (
                <Button mode="contained-tonal" compact icon="phone" buttonColor={colors.success}>
                  Call
                </Button>
              )}
              style={styles.contactItem}
            />
          ))}
        </Card.Content>
      </Card>

      <Button
        mode="contained"
        onPress={handleCallEmergency}
        buttonColor={colors.emergency}
        icon="call"
        style={styles.callButton}
        labelStyle={styles.callButtonLabel}
        contentStyle={styles.callButtonContent}
      >
        Call 911
      </Button>

      {emergency.aiSummary && (
        <Card style={[styles.aiCard, shadows.card]} mode="contained">
          <Card.Content>
            <View style={styles.aiHeader}>
              <Icon name="sparkles" size={20} color={colors.primary} />
              <Text style={styles.cardTitle}>AI Assessment</Text>
            </View>
            <Text style={styles.aiSummary}>{emergency.aiSummary}</Text>
          </Card.Content>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl * 2, gap: spacing.md },
  header: { marginTop: spacing.xxxl },
  title: { ...typography.h1 },

  inactiveCard: { backgroundColor: colors.surface },
  inactiveContent: { alignItems: 'center', paddingVertical: spacing.xxl },
  inactiveIconContainer: { marginBottom: spacing.lg },
  inactiveTitle: { ...typography.h2, marginTop: spacing.md },
  inactiveSubtext: { ...typography.body, textAlign: 'center', marginTop: spacing.sm },

  infoCard: { backgroundColor: colors.surface },
  cardTitle: { ...typography.h3, marginBottom: spacing.sm },
  contactItem: { paddingVertical: spacing.xs },
  noContacts: { ...typography.body, textAlign: 'center', padding: spacing.xl },

  activeCard: { backgroundColor: colors.emergency + '10', borderWidth: 2 },
  activeContent: { alignItems: 'center', paddingVertical: spacing.xl },
  activeIconPulse: { marginBottom: spacing.md },
  activeTimer: { fontSize: 48, fontWeight: '700', color: colors.emergency },
  activeStatus: { ...typography.body, color: colors.textSecondary, marginTop: spacing.sm },
  countdownBar: { width: '100%', height: 4, backgroundColor: colors.surfaceLight, borderRadius: 2, marginTop: spacing.md },
  countdownFill: { height: '100%', backgroundColor: colors.emergency, borderRadius: 2 },

  confirmButton: { borderRadius: borderRadius.md },
  confirmButtonLabel: { ...typography.button, color: colors.text },
  cancelButton: { borderRadius: borderRadius.md, borderColor: colors.border },
  cancelButtonLabel: { ...typography.button },

  locationCard: { backgroundColor: colors.surface },
  locationHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  locationInfo: { marginTop: spacing.md },
  locationCoords: { ...typography.caption, fontFamily: 'monospace' },
  locationSpeed: { ...typography.caption, marginTop: 4 },

  contactsCard: { backgroundColor: colors.surface },

  callButton: { borderRadius: borderRadius.md },
  callButtonLabel: { ...typography.button, color: colors.text },
  callButtonContent: { height: 52 },

  aiCard: { backgroundColor: colors.surface },
  aiHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  aiSummary: { ...typography.body, lineHeight: 22 },
});
