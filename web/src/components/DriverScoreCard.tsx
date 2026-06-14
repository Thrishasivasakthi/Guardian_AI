import React from 'react';
import { Card, CardContent, Typography, Box, LinearProgress, Grid } from '@mui/material';
import { motion } from 'framer-motion';
import type { DriverScore } from '../types';

interface DriverScoreCardProps {
  score: DriverScore;
}

const scoreColor = (score: number) => {
  if (score >= 80) return '#00e676';
  if (score >= 60) return '#ffab00';
  return '#ff4757';
};

const scoreGlow = (score: number) => {
  if (score >= 80) return 'rgba(0,230,118,0.4)';
  if (score >= 60) return 'rgba(255,171,0,0.4)';
  return 'rgba(255,71,87,0.4)';
};

const metrics = [
  { key: 'brakingScore', label: 'Braking' },
  { key: 'accelerationScore', label: 'Acceleration' },
  { key: 'corneringScore', label: 'Cornering' },
  { key: 'speedScore', label: 'Speed' },
  { key: 'distractionScore', label: 'Distraction' },
  { key: 'fatigueScore', label: 'Fatigue' },
] as const;

const DriverScoreCard: React.FC<DriverScoreCardProps> = ({ score }) => {
  const overallScore = score.overallScore ?? 0;
  const color = scoreColor(overallScore);
  const glow = scoreGlow(overallScore);

  return (
    <Card sx={{
      background: 'linear-gradient(135deg, rgba(12,16,40,0.9) 0%, rgba(6,9,24,0.95) 100%)',
      borderColor: `${color}20`,
    }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={3}>
          <Typography variant="h6" fontWeight={700} sx={{ color: '#e8eaf6' }}>Driver Score</Typography>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
          >
            <Box
              sx={{
                width: 68, height: 68, borderRadius: '50%',
                background: `linear-gradient(135deg, ${color}15, ${color}05)`,
                border: `3px solid ${color}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 0 24px ${glow}, inset 0 0 16px ${glow}`,
                position: 'relative',
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  inset: -6,
                  borderRadius: '50%',
                  border: `1px solid ${color}30`,
                },
              }}
            >
              <Typography variant="h4" fontWeight={800} sx={{
                background: `linear-gradient(135deg, ${color}, ${color}cc)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: `drop-shadow(0 0 8px ${glow})`,
              }}>
                {overallScore}
              </Typography>
            </Box>
          </motion.div>
        </Box>
        <Grid container spacing={1.5}>
          {metrics.map((metric, i) => {
            const val = score[metric.key] ?? 0;
            const mColor = scoreColor(val);
            const mGlow = scoreGlow(val);
            return (
              <Grid item xs={12} key={metric.key}>
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 * i }}
                >
                  <Box display="flex" alignItems="center" justifyContent="space-between" mb={0.5}>
                    <Typography variant="body2" sx={{ color: '#7986cb' }}>
                      {metric.label}
                    </Typography>
                    <Typography variant="body2" fontWeight={700} sx={{
                      background: `linear-gradient(135deg, ${mColor}, ${mColor}cc)`,
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}>
                      {val}
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={val}
                    sx={{
                      height: 6,
                      borderRadius: 3,
                      bgcolor: 'rgba(100,130,255,0.06)',
                      '& .MuiLinearProgress-bar': {
                        borderRadius: 3,
                        background: `linear-gradient(90deg, ${mColor}cc, ${mColor})`,
                        boxShadow: `0 0 8px ${mGlow}`,
                      },
                    }}
                  />
                </motion.div>
              </Grid>
            );
          })}
        </Grid>
      </CardContent>
    </Card>
  );
};

export default DriverScoreCard;
