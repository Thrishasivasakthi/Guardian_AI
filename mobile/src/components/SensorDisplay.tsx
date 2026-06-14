import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, borderRadius, spacing } from '../theme';
import { AccelerometerData, GyroscopeData } from '../types';

interface SensorDisplayProps {
  accelerometer: AccelerometerData | null;
  gyroscope: GyroscopeData | null;
  speed: number;
  style?: object;
}

function formatValue(value: number, decimals: number = 2): string {
  return value.toFixed(decimals);
}

export default function SensorDisplay({
  accelerometer,
  gyroscope,
  speed,
  style,
}: SensorDisplayProps) {
  const speedKmh = (speed * 3.6).toFixed(0);

  return (
    <View style={[styles.container, style]}>
      <View style={styles.row}>
        <View style={[styles.card, styles.speedCard]}>
          <Icon name="speedometer" size={20} color={colors.primary} />
          <Text style={styles.cardValue}>{speedKmh}</Text>
          <Text style={styles.cardLabel}>km/h</Text>
        </View>

        <View style={[styles.card, styles.accelCard]}>
          <Icon name="phone-portrait" size={16} color={colors.sensorAccel} />
          <Text style={[styles.cardValue, styles.smallValue]}>
            {accelerometer ? formatValue(accelerometer.x, 1) : '0.0'}
          </Text>
          <Text style={[styles.cardLabel, styles.compactLabel]}>ACCEL X</Text>
        </View>

        <View style={[styles.card, styles.accelCard]}>
          <Icon name="phone-portrait" size={16} color={colors.sensorAccel} />
          <Text style={[styles.cardValue, styles.smallValue]}>
            {accelerometer ? formatValue(accelerometer.y, 1) : '0.0'}
          </Text>
          <Text style={[styles.cardLabel, styles.compactLabel]}>ACCEL Y</Text>
        </View>

        <View style={[styles.card, styles.accelCard]}>
          <Icon name="phone-portrait" size={16} color={colors.sensorAccel} />
          <Text style={[styles.cardValue, styles.smallValue]}>
            {accelerometer ? formatValue(accelerometer.z, 1) : '0.0'}
          </Text>
          <Text style={[styles.cardLabel, styles.compactLabel]}>ACCEL Z</Text>
        </View>
      </View>

      <View style={styles.row}>
        <View style={[styles.card, styles.gyroCard]}>
          <Icon name="sync" size={16} color={colors.sensorGyro} />
          <Text style={[styles.cardValue, styles.smallValue]}>
            {gyroscope ? formatValue(gyroscope.x, 2) : '0.00'}
          </Text>
          <Text style={[styles.cardLabel, styles.compactLabel]}>GYRO X</Text>
        </View>

        <View style={[styles.card, styles.gyroCard]}>
          <Icon name="sync" size={16} color={colors.sensorGyro} />
          <Text style={[styles.cardValue, styles.smallValue]}>
            {gyroscope ? formatValue(gyroscope.y, 2) : '0.00'}
          </Text>
          <Text style={[styles.cardLabel, styles.compactLabel]}>GYRO Y</Text>
        </View>

        <View style={[styles.card, styles.gyroCard]}>
          <Icon name="sync" size={16} color={colors.sensorGyro} />
          <Text style={[styles.cardValue, styles.smallValue]}>
            {gyroscope ? formatValue(gyroscope.z, 2) : '0.00'}
          </Text>
          <Text style={[styles.cardLabel, styles.compactLabel]}>GYRO Z</Text>
        </View>

        <View style={[styles.card, styles.magnitudeCard]}>
          <Icon name="pulse" size={16} color={colors.sensorGPS} />
          <Text style={[styles.cardValue, styles.smallValue]}>
            {accelerometer ? formatValue(accelerometer.magnitude, 1) : '0.0'}
          </Text>
          <Text style={[styles.cardLabel, styles.compactLabel]}>MAG</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  speedCard: {
    borderColor: colors.primary,
    borderWidth: 2,
    padding: spacing.md,
  },
  accelCard: {
    borderColor: colors.sensorAccel,
  },
  gyroCard: {
    borderColor: colors.sensorGyro,
  },
  magnitudeCard: {
    borderColor: colors.sensorGPS,
  },
  cardValue: {
    ...typography.h3,
    marginTop: 4,
  },
  smallValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  cardLabel: {
    ...typography.caption,
    marginTop: 2,
  },
  compactLabel: {
    fontSize: 9,
  },
});
