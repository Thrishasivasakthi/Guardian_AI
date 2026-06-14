import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { colors, borderRadius, spacing } from '../theme';

interface RecordingWaveformProps {
  isRecording: boolean;
  amplitude?: number;
  barCount?: number;
  height?: number;
  color?: string;
}

export default function RecordingWaveform({
  isRecording,
  amplitude = 0.5,
  barCount = 30,
  height = 60,
  color = colors.emergency,
}: RecordingWaveformProps) {
  const animatedValues = useRef(
    Array.from({ length: barCount }, () => new Animated.Value(0.3))
  ).current;
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (isRecording) {
      startAnimation();
    } else {
      stopAnimation();
    }

    return () => {
      if (animationRef.current) {
        animationRef.current.stop();
      }
    };
  }, [isRecording]);

  const startAnimation = () => {
    const animations = animatedValues.map((animValue, index) => {
      const delay = index * 30;
      const baseHeight = 0.15 + Math.random() * 0.2;

      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(animValue, {
            toValue: baseHeight + amplitude * (0.5 + Math.random() * 0.5),
            duration: 150 + Math.random() * 100,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(animValue, {
            toValue: baseHeight,
            duration: 150 + Math.random() * 100,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ])
      );
    });

    animationRef.current = Animated.parallel(animations);
    animationRef.current.start();
  };

  const stopAnimation = () => {
    if (animationRef.current) {
      animationRef.current.stop();
      animationRef.current = null;
    }

    Animated.parallel(
      animatedValues.map((animValue) =>
        Animated.timing(animValue, {
          toValue: 0.1,
          duration: 300,
          easing: Easing.out(Easing.ease),
          useNativeDriver: false,
        })
      )
    ).start();
  };

  return (
    <View style={[styles.container, { height }]}>
      <View style={styles.waveform}>
        {animatedValues.map((animValue, index) => (
          <Animated.View
            key={index}
            style={[
              styles.bar,
              {
                backgroundColor: isRecording ? color : colors.textMuted,
                height: animValue.interpolate({
                  inputRange: [0, 1],
                  outputRange: [4, height - 8],
                }),
                opacity: isRecording ? 1 : 0.4,
              },
            ]}
          />
        ))}
      </View>
      {isRecording && (
        <View style={styles.indicator}>
          <View style={[styles.recordingDot, { backgroundColor: color }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    overflow: 'hidden',
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    gap: 2,
  },
  bar: {
    width: 3,
    borderRadius: 1.5,
    minHeight: 4,
  },
  indicator: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
