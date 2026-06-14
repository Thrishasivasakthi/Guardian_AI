import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Card, Button, Switch, Slider, List, Divider, TextInput, IconButton } from 'react-native-paper';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { backgroundService } from '../services/backgroundService';
import { AppSettings, EmergencyContact } from '../types';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

const defaultSettings: AppSettings = {
  crashDetectionSensitivity: 'medium',
  backgroundMonitoring: true,
  pushNotifications: true,
  emergencyAutoContact: true,
  emergencyCountdown: 10,
  voiceRecordingEnabled: true,
  locationSharingDefault: true,
  speedLimit: 120,
  fatigueTimerMinutes: 120,
  darkMode: true,
};

export default function SettingsScreen({ navigation }: any) {
  const { user, updateProfile } = useAuth();
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>([]);
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactRelationship, setNewContactRelationship] = useState('');

  useEffect(() => {
    loadSettings();
    if (user?.emergencyContacts) {
      setEmergencyContacts(user.emergencyContacts);
    }
  }, [user]);

  const loadSettings = async () => {
    try {
      const stored = await AsyncStorage.getItem('app_settings');
      if (stored) {
        setSettings({ ...defaultSettings, ...JSON.parse(stored) });
      }
    } catch (error) {
      console.warn('Failed to load settings:', error);
    }
  };

  const saveSettings = async (newSettings: AppSettings) => {
    setSettings(newSettings);
    try {
      await AsyncStorage.setItem('app_settings', JSON.stringify(newSettings));
      if (newSettings.crashDetectionSensitivity !== settings.crashDetectionSensitivity) {
        backgroundService.setSensitivity(newSettings.crashDetectionSensitivity);
      }
    } catch (error) {
      console.warn('Failed to save settings:', error);
    }
  };

  const addEmergencyContact = async () => {
    if (!newContactName || !newContactPhone) {
      Alert.alert('Error', 'Please fill in name and phone number');
      return;
    }

    const newContact: EmergencyContact = {
      id: Date.now().toString(),
      name: newContactName,
      phone: newContactPhone,
      relationship: newContactRelationship || 'Other',
      isPrimary: emergencyContacts.length === 0,
    };

    const updated = [...emergencyContacts, newContact];
    setEmergencyContacts(updated);
    setNewContactName('');
    setNewContactPhone('');
    setNewContactRelationship('');

    try {
      await updateProfile({ emergencyContacts: updated });
    } catch (error) {
      Alert.alert('Error', 'Failed to save contact');
    }
  };

  const removeEmergencyContact = (contactId: string) => {
    Alert.alert('Remove Contact', 'Remove this emergency contact?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const updated = emergencyContacts.filter((c) => c.id !== contactId);
          setEmergencyContacts(updated);
          try {
            await updateProfile({ emergencyContacts: updated });
          } catch (error) {
            Alert.alert('Error', 'Failed to remove contact');
          }
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Button mode="text" onPress={() => navigation.goBack()} icon="arrow-left" labelStyle={styles.backLabel} textColor={colors.textSecondary}>Back</Button>
        <Text style={styles.title}>Settings</Text>
      </View>

      <Card style={[styles.sectionCard, shadows.card]} mode="contained">
        <Card.Content>
          <Text style={styles.sectionTitle}>Crash Detection</Text>
          <Text style={styles.settingLabel}>Sensitivity</Text>
          <View style={styles.sensitivityRow}>
            {(['low', 'medium', 'high'] as const).map((level) => (
              <Button
                key={level}
                mode={settings.crashDetectionSensitivity === level ? 'contained' : 'outlined'}
                onPress={() => saveSettings({ ...settings, crashDetectionSensitivity: level })}
                buttonColor={settings.crashDetectionSensitivity === level ? colors.primary : undefined}
                style={styles.sensitivityButton}
                labelStyle={styles.sensitivityLabel}
              >
                {level.charAt(0).toUpperCase() + level.slice(1)}
              </Button>
            ))}
          </View>
          <Text style={styles.settingHint}>
            Higher sensitivity detects smaller impacts but may increase false positives.
          </Text>
        </Card.Content>
      </Card>

      <Card style={[styles.sectionCard, shadows.card]} mode="contained">
        <Card.Content>
          <Text style={styles.sectionTitle}>Monitoring</Text>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Background Monitoring</Text>
              <Text style={styles.settingHint}>Continuously monitor sensors when app is in background</Text>
            </View>
            <Switch
              value={settings.backgroundMonitoring}
              onValueChange={(v) => saveSettings({ ...settings, backgroundMonitoring: v })}
              color={colors.primary}
            />
          </View>

          <Divider style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Voice Recording</Text>
              <Text style={styles.settingHint}>Enable witness statement recording after crashes</Text>
            </View>
            <Switch
              value={settings.voiceRecordingEnabled}
              onValueChange={(v) => saveSettings({ ...settings, voiceRecordingEnabled: v })}
              color={colors.primary}
            />
          </View>

          <Divider style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Location Sharing</Text>
              <Text style={styles.settingHint}>Share location with emergency contacts by default</Text>
            </View>
            <Switch
              value={settings.locationSharingDefault}
              onValueChange={(v) => saveSettings({ ...settings, locationSharingDefault: v })}
              color={colors.primary}
            />
          </View>
        </Card.Content>
      </Card>

      <Card style={[styles.sectionCard, shadows.card]} mode="contained">
        <Card.Content>
          <Text style={styles.sectionTitle}>Notifications</Text>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Push Notifications</Text>
              <Text style={styles.settingHint}>Receive alerts about risks and emergencies</Text>
            </View>
            <Switch
              value={settings.pushNotifications}
              onValueChange={(v) => saveSettings({ ...settings, pushNotifications: v })}
              color={colors.primary}
            />
          </View>

          <Divider style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Auto-Contact on Crash</Text>
              <Text style={styles.settingHint}>Automatically notify contacts when crash is detected</Text>
            </View>
            <Switch
              value={settings.emergencyAutoContact}
              onValueChange={(v) => saveSettings({ ...settings, emergencyAutoContact: v })}
              color={colors.primary}
            />
          </View>
        </Card.Content>
      </Card>

      <Card style={[styles.sectionCard, shadows.card]} mode="contained">
        <Card.Content>
          <Text style={styles.sectionTitle}>Emergency Countdown</Text>
          <Text style={styles.settingLabel}>{settings.emergencyCountdown} seconds</Text>
          <Slider
            value={settings.emergencyCountdown}
            onValueChange={(v) => saveSettings({ ...settings, emergencyCountdown: Math.round(v) })}
            minimumValue={5}
            maximumValue={30}
            step={1}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={colors.surfaceLight}
            thumbTintColor={colors.primary}
            style={styles.slider}
          />
          <Text style={styles.settingHint}>Time before emergency contacts are notified</Text>
        </Card.Content>
      </Card>

      <Card style={[styles.sectionCard, shadows.card]} mode="contained">
        <Card.Content>
          <Text style={styles.sectionTitle}>Safety Limits</Text>

          <View style={styles.limitRow}>
            <Text style={styles.settingLabel}>Speed Limit Alert</Text>
            <Text style={styles.limitValue}>{settings.speedLimit} km/h</Text>
          </View>
          <Slider
            value={settings.speedLimit}
            onValueChange={(v) => saveSettings({ ...settings, speedLimit: Math.round(v) })}
            minimumValue={60}
            maximumValue={200}
            step={10}
            minimumTrackTintColor={colors.warning}
            maximumTrackTintColor={colors.surfaceLight}
            thumbTintColor={colors.warning}
            style={styles.slider}
          />

          <Divider style={styles.divider} />

          <View style={styles.limitRow}>
            <Text style={styles.settingLabel}>Fatigue Timer</Text>
            <Text style={styles.limitValue}>{settings.fatigueTimerMinutes} min</Text>
          </View>
          <Slider
            value={settings.fatigueTimerMinutes}
            onValueChange={(v) => saveSettings({ ...settings, fatigueTimerMinutes: Math.round(v) })}
            minimumValue={30}
            maximumValue={240}
            step={15}
            minimumTrackTintColor={colors.danger}
            maximumTrackTintColor={colors.surfaceLight}
            thumbTintColor={colors.danger}
            style={styles.slider}
          />
          <Text style={styles.settingHint}>Get warned to take a break after this duration</Text>
        </Card.Content>
      </Card>

      <Card style={[styles.sectionCard, shadows.card]} mode="contained">
        <Card.Content>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Emergency Contacts</Text>
          </View>

          {emergencyContacts.map((contact) => (
            <View key={contact.id} style={styles.contactItem}>
              <View style={styles.contactInfo}>
                <Icon name="person-circle" size={32} color={colors.primary} />
                <View style={styles.contactDetails}>
                  <Text style={styles.contactName}>{contact.name}</Text>
                  <Text style={styles.contactPhone}>{contact.phone} - {contact.relationship}</Text>
                </View>
              </View>
              <IconButton
                icon="trash-outline"
                size={20}
                iconColor={colors.danger}
                onPress={() => removeEmergencyContact(contact.id)}
              />
            </View>
          ))}

          <Divider style={styles.divider} />

          <Text style={styles.addContactTitle}>Add Contact</Text>
          <TextInput
            label="Name"
            value={newContactName}
            onChangeText={setNewContactName}
            mode="outlined"
            outlineColor={colors.border}
            activeOutlineColor={colors.primary}
            style={styles.contactInput}
            textColor={colors.text}
            theme={{ colors: { background: colors.surface, placeholder: colors.textMuted } }}
          />
          <TextInput
            label="Phone Number"
            value={newContactPhone}
            onChangeText={setNewContactPhone}
            mode="outlined"
            keyboardType="phone-pad"
            outlineColor={colors.border}
            activeOutlineColor={colors.primary}
            style={styles.contactInput}
            textColor={colors.text}
            theme={{ colors: { background: colors.surface, placeholder: colors.textMuted } }}
          />
          <TextInput
            label="Relationship"
            value={newContactRelationship}
            onChangeText={setNewContactRelationship}
            mode="outlined"
            placeholder="e.g., Spouse, Parent, Friend"
            outlineColor={colors.border}
            activeOutlineColor={colors.primary}
            style={styles.contactInput}
            textColor={colors.text}
            theme={{ colors: { background: colors.surface, placeholder: colors.textMuted } }}
          />
          <Button
            mode="contained"
            onPress={addEmergencyContact}
            icon="person-add"
            buttonColor={colors.primary}
            style={styles.addButton}
            disabled={!newContactName || !newContactPhone}
          >
            Add Contact
          </Button>
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl * 2, gap: spacing.md },
  header: { marginTop: spacing.xxxl },
  backLabel: { fontSize: 14, alignSelf: 'flex-start' },
  title: { ...typography.h1, marginTop: spacing.sm },

  sectionCard: { backgroundColor: colors.surface },
  sectionTitle: { ...typography.h3, marginBottom: spacing.md },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  settingInfo: { flex: 1, marginRight: spacing.md },
  settingLabel: { ...typography.body, fontWeight: '600', color: colors.text },
  settingHint: { ...typography.caption, marginTop: 2 },
  divider: { marginVertical: spacing.md, backgroundColor: colors.border },

  sensitivityRow: { flexDirection: 'row', gap: spacing.sm },
  sensitivityButton: { flex: 1, borderRadius: borderRadius.md },
  sensitivityLabel: { fontSize: 12 },

  slider: { marginVertical: spacing.sm },
  limitRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  limitValue: { ...typography.body, color: colors.primary, fontWeight: '600' },

  contactItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm },
  contactInfo: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  contactDetails: { flex: 1 },
  contactName: { ...typography.body, fontWeight: '600' },
  contactPhone: { ...typography.caption, marginTop: 2 },

  addContactTitle: { ...typography.body, fontWeight: '600', marginBottom: spacing.md, marginTop: spacing.sm },
  contactInput: { marginBottom: spacing.sm },
  addButton: { borderRadius: borderRadius.md, marginTop: spacing.sm },
});
