import React, { useState } from 'react';
import {
  Card, CardContent, Typography, Box, Switch, FormControlLabel,
  Divider, Slider, Grid, Button, Paper, Snackbar,
} from '@mui/material';
import {
  Notifications, Security, Speed, DarkMode, VolumeUp,
  LocationOn, Save, RestartAlt,
} from '@mui/icons-material';

interface SettingsState {
  notifications: boolean;
  soundAlerts: boolean;
  autoEmergency: boolean;
  locationSharing: boolean;
  darkMode: boolean;
  speedAlertThreshold: number;
  riskAlertThreshold: number;
  sensorDataInterval: number;
  fatigueDetection: boolean;
  distractionDetection: boolean;
}

const defaultSettings: SettingsState = {
  notifications: true,
  soundAlerts: true,
  autoEmergency: true,
  locationSharing: true,
  darkMode: true,
  speedAlertThreshold: 80,
  riskAlertThreshold: 70,
  sensorDataInterval: 2,
  fatigueDetection: true,
  distractionDetection: true,
};

const Settings: React.FC = () => {
  const [settings, setSettings] = useState<SettingsState>(() => {
    const saved = localStorage.getItem('guardianSettings');
    return saved ? { ...defaultSettings, ...JSON.parse(saved) } : defaultSettings;
  });
  const [snackbar, setSnackbar] = useState('');

  const handleChange = (key: keyof SettingsState, value: boolean | number) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    localStorage.setItem('guardianSettings', JSON.stringify(settings));
    setSnackbar('Settings saved successfully');
  };

  const handleReset = () => {
    setSettings(defaultSettings);
    localStorage.removeItem('guardianSettings');
    setSnackbar('Settings reset to defaults');
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4" fontWeight={700}>Settings</Typography>
          <Typography variant="body2" color="text.secondary">
            Configure your GUARDIAN AI preferences
          </Typography>
        </Box>
        <Box display="flex" gap={1}>
          <Button startIcon={<RestartAlt />} onClick={handleReset}>Reset</Button>
          <Button variant="contained" startIcon={<Save />} onClick={handleSave}>
            Save Settings
          </Button>
        </Box>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                <Notifications sx={{ mr: 0.5, verticalAlign: 'middle' }} /> Notifications
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Box display="flex" flexDirection="column" gap={0.5}>
                <FormControlLabel
                  control={<Switch checked={settings.notifications} onChange={(e) => handleChange('notifications', e.target.checked)} />}
                  label="Enable Push Notifications"
                />
                <FormControlLabel
                  control={<Switch checked={settings.soundAlerts} onChange={(e) => handleChange('soundAlerts', e.target.checked)} />}
                  label="Sound Alerts"
                />
                <FormControlLabel
                  control={<Switch checked={settings.autoEmergency} onChange={(e) => handleChange('autoEmergency', e.target.checked)} />}
                  label="Auto-Trigger Emergency on Crash Detection"
                />
                <FormControlLabel
                  control={<Switch checked={settings.locationSharing} onChange={(e) => handleChange('locationSharing', e.target.checked)} />}
                  label="Share Location with Emergency Contacts"
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                <Speed sx={{ mr: 0.5, verticalAlign: 'middle' }} /> Alert Thresholds
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <Box mb={3}>
                <Typography variant="body2" gutterBottom>
                  Speed Alert Threshold: <strong>{settings.speedAlertThreshold} mph</strong>
                </Typography>
                <Slider
                  value={settings.speedAlertThreshold}
                  onChange={(_, v) => handleChange('speedAlertThreshold', v as number)}
                  min={40}
                  max={120}
                  marks={[
                    { value: 40, label: '40' },
                    { value: 80, label: '80' },
                    { value: 120, label: '120' },
                  ]}
                  sx={{ color: settings.speedAlertThreshold > 90 ? '#f44336' : settings.speedAlertThreshold > 70 ? '#ff9800' : '#4caf50' }}
                />
              </Box>

              <Box mb={3}>
                <Typography variant="body2" gutterBottom>
                  Risk Alert Threshold: <strong>{settings.riskAlertThreshold}/100</strong>
                </Typography>
                <Slider
                  value={settings.riskAlertThreshold}
                  onChange={(_, v) => handleChange('riskAlertThreshold', v as number)}
                  min={30}
                  max={90}
                  marks={[
                    { value: 30, label: '30' },
                    { value: 60, label: '60' },
                    { value: 90, label: '90' },
                  ]}
                  sx={{ color: settings.riskAlertThreshold > 70 ? '#f44336' : settings.riskAlertThreshold > 50 ? '#ff9800' : '#4caf50' }}
                />
              </Box>

              <Box>
                <Typography variant="body2" gutterBottom>
                  Sensor Data Interval: <strong>{settings.sensorDataInterval}s</strong>
                </Typography>
                <Slider
                  value={settings.sensorDataInterval}
                  onChange={(_, v) => handleChange('sensorDataInterval', v as number)}
                  min={1}
                  max={10}
                  step={1}
                  marks={[
                    { value: 1, label: '1s' },
                    { value: 5, label: '5s' },
                    { value: 10, label: '10s' },
                  ]}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                <Security sx={{ mr: 0.5, verticalAlign: 'middle' }} /> AI Detection
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Box display="flex" flexDirection="column" gap={0.5}>
                <FormControlLabel
                  control={<Switch checked={settings.fatigueDetection} onChange={(e) => handleChange('fatigueDetection', e.target.checked)} />}
                  label="Fatigue Detection"
                />
                <FormControlLabel
                  control={<Switch checked={settings.distractionDetection} onChange={(e) => handleChange('distractionDetection', e.target.checked)} />}
                  label="Distraction Detection"
                />
              </Box>
              <Paper sx={{ p: 2, mt: 2, bgcolor: '#0a1628', border: '1px solid #1e3048' }}>
                <Typography variant="caption" color="text.secondary">
                  AI detection uses sensor data and driving patterns to identify potential fatigue and distraction.
                  These features require device sensors to be enabled.
                </Typography>
              </Paper>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                <LocationOn sx={{ mr: 0.5, verticalAlign: 'middle' }} /> Privacy
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Paper sx={{ p: 2, bgcolor: '#0a1628', border: '1px solid #1e3048' }}>
                <Typography variant="body2" fontWeight={500} gutterBottom>Data Collection</Typography>
                <Typography variant="caption" color="text.secondary">
                  GUARDIAN AI collects sensor data (accelerometer, gyroscope, GPS) to provide risk assessments and
                  emergency response features. Location data is only shared with emergency contacts during active
                  emergencies. All data is encrypted and stored securely.
                </Typography>
              </Paper>
              <Paper sx={{ p: 2, mt: 1.5, bgcolor: '#0a1628', border: '1px solid #1e3048' }}>
                <Typography variant="body2" fontWeight={500} gutterBottom>Data Retention</Typography>
                <Typography variant="caption" color="text.secondary">
                  Sensor data is retained for 90 days. Incident data and insurance reports are retained for 7 years
                  as required for insurance and legal purposes.
                </Typography>
              </Paper>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Snackbar open={!!snackbar} autoHideDuration={4000} onClose={() => setSnackbar('')} message={snackbar} />
    </Box>
  );
};

export default Settings;
