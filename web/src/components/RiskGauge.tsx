import React from 'react';
import { Box, Typography } from '@mui/material';
import { motion } from 'framer-motion';

interface RiskGaugeProps {
  score: number;
  size?: number;
  showLabel?: boolean;
  animated?: boolean;
}

const getRiskColor = (score: number): string => {
  if (score <= 25) return '#00e676';
  if (score <= 50) return '#ffab00';
  if (score <= 75) return '#ff6d00';
  return '#ff4757';
};

const getRiskGlow = (score: number): string => {
  if (score <= 25) return 'rgba(0,230,118,0.4)';
  if (score <= 50) return 'rgba(255,171,0,0.4)';
  if (score <= 75) return 'rgba(255,109,0,0.4)';
  return 'rgba(255,71,87,0.4)';
};

const getRiskLabel = (score: number): string => {
  if (score <= 25) return 'Low Risk';
  if (score <= 50) return 'Moderate';
  if (score <= 75) return 'High Risk';
  return 'Critical';
};

const getRiskGradient = (score: number): [string, string] => {
  if (score <= 25) return ['#00e676', '#00c853'];
  if (score <= 50) return ['#ffab00', '#ff6d00'];
  if (score <= 75) return ['#ff6d00', '#ff4757'];
  return ['#ff4757', '#c0392b'];
};

const RiskGauge: React.FC<RiskGaugeProps> = ({ score, size = 180, showLabel = true, animated = true }) => {
  const color = getRiskColor(score);
  const glow = getRiskGlow(score);
  const label = getRiskLabel(score);
  const [gradStart, gradEnd] = getRiskGradient(score);
  const gradientId = `riskGrad-${Math.round(score)}`;
  const circumference = 2 * Math.PI * 60;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <Box display="flex" flexDirection="column" alignItems="center" gap={1.5}>
      <Box position="relative" width={size} height={size}>
        <svg width={size} height={size} viewBox="0 0 140 140">
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gradStart} />
              <stop offset="100%" stopColor={gradEnd} />
            </linearGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>
          {/* Background track */}
          <circle
            cx="70" cy="70" r="60"
            fill="none"
            stroke="rgba(100,130,255,0.06)"
            strokeWidth="10"
          />
          {/* Glow layer */}
          <motion.circle
            cx="70" cy="70" r="60"
            fill="none"
            stroke={color}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference}
            animate={{ strokeDashoffset }}
            transition={animated ? { duration: 1.2, ease: [0.4, 0, 0.2, 1] } : { duration: 0 }}
            transform="rotate(-90 70 70)"
            opacity={0.15}
            filter="url(#glow)"
          />
          {/* Main arc */}
          <motion.circle
            cx="70" cy="70" r="60"
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference}
            animate={{ strokeDashoffset }}
            transition={animated ? { duration: 1.2, ease: [0.4, 0, 0.2, 1] } : { duration: 0 }}
            transform="rotate(-90 70 70)"
            style={{ filter: `drop-shadow(0 0 6px ${glow})` }}
          />
          {/* Dot at the end of arc */}
          {score > 5 && (
            <motion.circle
              cx="70" cy="10" r="4"
              fill={color}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: animated ? 1 : 0 }}
              style={{ filter: `drop-shadow(0 0 6px ${glow})` }}
              transform={`rotate(${(score / 100) * 360} 70 70)`}
            />
          )}
        </svg>
        <Box
          position="absolute"
          top="50%"
          left="50%"
          transform="translate(-50%, -50%)"
          textAlign="center"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.5, type: 'spring', stiffness: 200 }}
          >
            <Typography
              variant="h2"
              fontWeight={800}
              sx={{
                background: `linear-gradient(135deg, ${gradStart}, ${gradEnd})`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: `drop-shadow(0 0 12px ${glow})`,
                lineHeight: 1,
                fontSize: { xs: '2rem', md: '2.5rem' },
              }}
            >
              {Math.round(score)}
            </Typography>
            <Typography variant="caption" sx={{ color: '#5c6bc0', fontSize: '0.7rem', fontWeight: 500 }}>
              / 100
            </Typography>
          </motion.div>
        </Box>
      </Box>
      {showLabel && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.4 }}
        >
          <Typography
            variant="body1"
            fontWeight={700}
            sx={{
              background: `linear-gradient(135deg, ${gradStart}, ${gradEnd})`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: `drop-shadow(0 0 8px ${glow})`,
              textAlign: 'center',
              letterSpacing: '0.03em',
            }}
          >
            {label}
          </Typography>
        </motion.div>
      )}
    </Box>
  );
};

export default RiskGauge;
