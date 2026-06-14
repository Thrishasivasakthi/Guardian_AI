import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { Text } from 'react-native-paper';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { colors, typography, borderRadius } from '../theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface RiskGaugeProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  animated?: boolean;
  showLabel?: boolean;
}

function getRiskColor(score: number): string {
  if (score <= 25) return colors.riskLow;
  if (score <= 50) return colors.riskMedium;
  if (score <= 75) return colors.riskHigh;
  return colors.riskCritical;
}

function getRiskLabel(score: number): string {
  if (score <= 15) return 'Very Low';
  if (score <= 25) return 'Low';
  if (score <= 40) return 'Moderate';
  if (score <= 60) return 'Elevated';
  if (score <= 75) return 'High';
  if (score <= 90) return 'Very High';
  return 'Critical';
}

export default function RiskGauge({
  score,
  size = 200,
  strokeWidth = 14,
  animated = true,
  showLabel = true,
}: RiskGaugeProps) {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const riskColor = getRiskColor(score);

  useEffect(() => {
    if (animated) {
      Animated.timing(animatedValue, {
        toValue: score,
        duration: 1500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    } else {
      animatedValue.setValue(score);
    }
  }, [score, animated, animatedValue]);

  const strokeDashoffset = animatedValue.interpolate({
    inputRange: [0, 100],
    outputRange: [circumference, 0],
    extrapolate: 'clamp',
  });

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={styles.svg}>
        <Defs>
          <LinearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={riskColor} stopOpacity="0.3" />
            <Stop offset="100%" stopColor={riskColor} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.surfaceLight}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#gradient)"
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.content}>
        <Animated.Text
          style={[
            styles.score,
            {
              color: riskColor,
              fontSize: size * 0.22,
            },
          ]}
        >
          {animatedValue.__getValue
            ? Math.round(animatedValue.__getValue())
            : score}
        </Animated.Text>
        <Text style={[styles.label, { fontSize: size * 0.065 }]}>
          RISK SCORE
        </Text>
        {showLabel && (
          <Text style={[styles.riskLabel, { color: riskColor, fontSize: size * 0.06 }]}>
            {getRiskLabel(score)}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    position: 'absolute',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  score: {
    fontWeight: '700',
    textAlign: 'center',
  },
  label: {
    ...typography.label,
    marginTop: 4,
    textAlign: 'center',
  },
  riskLabel: {
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
});
