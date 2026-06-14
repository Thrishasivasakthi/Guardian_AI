import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { Text } from 'react-native-paper';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, shadows, borderRadius, spacing } from '../theme';

interface EmergencyButtonProps {
  onPress: () => void;
  isActive?: boolean;
  size?: number;
  disabled?: boolean;
}

export default function EmergencyButton({
  onPress,
  isActive = false,
  size = 120,
  disabled = false,
}: EmergencyButtonProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.4)).current;
  const isActiveRef = useRef(isActive);

  useEffect(() => {
    isActiveRef.current = isActive;

    if (isActive) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

      const glow = Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 0.8,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0.4,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

      pulse.start();
      glow.start();

      return () => {
        pulse.stop();
        glow.stop();
      };
    } else {
      pulseAnim.setValue(1);
      glowAnim.setValue(0.4);
    }
  }, [isActive, pulseAnim, glowAnim]);

  const handlePress = () => {
    if (!disabled) {
      onPress();
    }
  };

  return (
    <View style={styles.wrapper}>
      {isActive && (
        <Animated.View
          style={[
            styles.glowRing,
            {
              width: size + 40,
              height: size + 40,
              borderRadius: (size + 40) / 2,
              opacity: glowAnim,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />
      )}
      <Animated.View
        style={[
          styles.container,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            transform: [{ scale: disabled ? 0.95 : pulseAnim }],
          },
          isActive && styles.activeContainer,
          disabled && styles.disabledContainer,
          shadows.emergency,
        ]}
      >
        <Animated.View
          style={[
            styles.button,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
            },
            isActive && styles.activeButton,
          ]}
        >
          <Icon
            name={isActive ? 'warning' : 'emergency'}
            size={size * 0.35}
            color={colors.text}
          />
          <Text
            style={[
              styles.label,
              { fontSize: size * 0.1 },
            ]}
          >
            {isActive ? 'ACTIVE' : 'SOS'}
          </Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowRing: {
    position: 'absolute',
    backgroundColor: colors.emergency,
  },
  container: {
    backgroundColor: colors.emergency,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  activeContainer: {
    backgroundColor: colors.emergencyDark,
  },
  disabledContainer: {
    opacity: 0.6,
  },
  button: {
    backgroundColor: colors.emergency,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeButton: {
    backgroundColor: colors.emergencyDark,
  },
  label: {
    ...typography.button,
    color: colors.text,
    marginTop: 4,
    letterSpacing: 2,
  },
});
