import React, { useEffect, useState, useCallback } from 'react';
import {
  Grid, Card, CardContent, Typography, Box, Button, Chip,
  LinearProgress, Divider, Paper, Alert, Skeleton,
} from '@mui/material';
import {
  Speed, Warning, TrendingUp, TrendingDown, Remove,
  WbSunny, Nightlight, Restaurant, Memory, Refresh,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  BarChart, Bar, Cell,
} from 'recharts';
import { format } from 'date-fns';
import RiskGauge from '../components/RiskGauge';
import SensorPanel from '../components/SensorPanel';
import { useSensorData } from '../hooks/useSensorData';
import { useRiskScore } from '../hooks/useRiskScore';
import type { RiskFactor } from '../types';

const trendIcon = (trend: string) => {
  if (trend === 'increasing') return <TrendingUp sx={{ fontSize: 14, color: '#f44336' }} />;
  if (trend === 'decreasing') return <TrendingDown sx={{ fontSize: 14, color: '#4caf50' }} />;
  return <Remove sx={{ fontSize: 14, color: '#90a4ae' }} />;
};

const RiskMonitor: React.FC = () => {
  const {
    currentScore, history, factors, prediction, confidence,
    recommendedAction, isLoading, isMonitoring,
    fetchRiskScore, startMonitoring, stopMonitoring,
  } = useRiskScore();
  const { accelerometer, gyroscope, gps, speed, heading, isCollecting, startCollecting } = useSensorData();
  const altitude = gps?.altitude ?? 0;
  const accuracy = gps?.accuracy ?? 0;
  const [riskHistory, setRiskHistory] = useState<{ time: string; score: number }[]>([]);

  useEffect(() => {
    startMonitoring();
    if (!isCollecting) startCollecting();
    return () => stopMonitoring();
  }, []);

  useEffect(() => {
    if (history.length > 0) {
      setRiskHistory(
        history.map((r) => ({
          time: r.timestamp && !isNaN(new Date(r.timestamp).getTime()) ? format(new Date(r.timestamp), 'HH:mm') : '',
          score: r.score ?? 0,
        }))
      );
    }
  }, [history]);

  const radarData = (factors || []).map((f) => ({
    factor: f.name,
    score: f.score ?? 0,
    fullMark: 100,
  }));

  const barData = (factors || []).map((f) => ({
    name: f.name,
    score: f.score ?? 0,
    weight: f.weight ?? 1,
    color: (f.score ?? 0) > 75 ? '#f44336' : (f.score ?? 0) > 50 ? '#ff9800' : '#4caf50',
  }));

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4" fontWeight={700}>Risk Monitor</Typography>
          <Typography variant="body2" color="text.secondary">
            Real-time risk assessment and sensor data
          </Typography>
        </Box>
        <Chip
          label={isCollecting && isMonitoring ? 'Monitoring Active' : 'Inactive'}
          color={isCollecting && isMonitoring ? 'success' : 'default'}
          icon={<Speed sx={{ fontSize: 14 }} />}
        />
      </Box>

      <Grid container spacing={3}>
        {/* Current Risk Score */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom fontWeight={600}>Current Risk</Typography>
              <Box display="flex" justifyContent="center" py={2}>
                <RiskGauge score={currentScore?.score ?? 0} size={220} />
              </Box>
              {recommendedAction && (
                <Alert
                  severity={(currentScore?.score ?? 0) > 70 ? 'error' : (currentScore?.score ?? 0) > 40 ? 'warning' : 'info'}
                  sx={{ mt: 2, borderRadius: 2 }}
                >
                  <Typography variant="body2" fontWeight={600}>{recommendedAction}</Typography>
                </Alert>
              )}
              {prediction && (
                <Paper sx={{ p: 2, mt: 2, bgcolor: '#0a1628', border: '1px solid #1e3048' }}>
                  <Typography variant="caption" color="text.secondary">AI Prediction</Typography>
                  <Typography variant="body2" mt={0.5}>{prediction}</Typography>
                  <Box mt={1}>
                    <Typography variant="caption" color="text.secondary">
                      Confidence: {((confidence ?? 0) * 100).toFixed(0)}%
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={(confidence ?? 0) * 100}
                      sx={{
                        height: 4, borderRadius: 2, mt: 0.5,
                        bgcolor: '#1e3048',
                        '& .MuiLinearProgress-bar': {
                          borderRadius: 2,
                          bgcolor: confidence > 0.8 ? '#4caf50' : '#ff9800',
                        },
                      }}
                    />
                  </Box>
                </Paper>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Risk History Chart */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom fontWeight={600}>Risk Score History (24h)</Typography>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={riskHistory}>
                  <XAxis dataKey="time" stroke="#546e7a" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} stroke="#546e7a" tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ background: '#1a2332', border: '1px solid #2a3a4e', borderRadius: 8 }}
                    labelStyle={{ color: '#90a4ae' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#1e88e5"
                    strokeWidth={2}
                    dot={{ fill: '#1e88e5', r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Radar Chart */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom fontWeight={600}>Risk Factors Overview</Typography>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#1e3048" />
                  <PolarAngleAxis dataKey="factor" tick={{ fill: '#90a4ae', fontSize: 12 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#546e7a', fontSize: 10 }} />
                  <Radar
                    name="Risk"
                    dataKey="score"
                    stroke="#f44336"
                    fill="#f44336"
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Risk Factors Bar */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom fontWeight={600}>Factor Breakdown</Typography>
              <Box display="flex" flexDirection="column" gap={1.5}>
                {factors.map((factor, i) => (
                  <motion.div
                    key={factor.name}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Box>
                      <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
                        <Box display="flex" alignItems="center" gap={0.5}>
                          <Typography variant="body2" fontWeight={500}>{factor.name}</Typography>
                          {trendIcon(factor.trend ?? '')}
                        </Box>
                        <Box display="flex" alignItems="center" gap={1}>
                          <Typography variant="body2" fontWeight={600}>
                            {Math.round(factor.score)}
                          </Typography>
                          <Chip
                            size="small"
                            label={`×${(factor.weight ?? 1).toFixed(1)}`}
                            sx={{ height: 18, fontSize: '0.65rem', bgcolor: '#1e3048' }}
                          />
                        </Box>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={factor.score}
                        sx={{
                          height: 8, borderRadius: 4,
                          bgcolor: '#1e3048',
                          '& .MuiLinearProgress-bar': {
                            borderRadius: 4,
                            bgcolor: factor.score > 75 ? '#f44336' : factor.score > 50 ? '#ff9800' : '#4caf50',
                          },
                        }}
                      />
                      {factor.description && (
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                          {factor.description}
                        </Typography>
                      )}
                    </Box>
                  </motion.div>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Sensor Panel */}
        <Grid item xs={12} md={6}>
          <SensorPanel
            speed={speed}
            heading={heading}
            latitude={gps?.latitude ?? 0}
            longitude={gps?.longitude ?? 0}
            accuracy={accuracy}
            altitude={altitude}
            accelerometer={accelerometer}
            gyroscope={gyroscope}
          />
        </Grid>

        {/* Speed Risk Meter */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom fontWeight={600}>
                <Speed sx={{ mr: 0.5, verticalAlign: 'middle' }} /> Speed Risk
              </Typography>
              <Box textAlign="center" py={3}>
                <Typography variant="h2" fontWeight={700} sx={{ color: speed > 80 ? '#f44336' : speed > 60 ? '#ff9800' : '#4caf50' }}>
                  {(speed * 0.621371).toFixed(0)}
                </Typography>
                <Typography variant="body2" color="text.secondary">mph</Typography>
              </Box>
              <Box sx={{ px: 2 }}>
                <Box display="flex" justifyContent="space-between" mb={0.5}>
                  <Typography variant="caption" color="text.secondary">Safe</Typography>
                  <Typography variant="caption" color="text.secondary">Moderate</Typography>
                  <Typography variant="caption" color="text.secondary">Dangerous</Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={Math.min(speed * 1.25, 100)}
                  sx={{
                    height: 12, borderRadius: 6,
                    bgcolor: '#1e3048',
                    '& .MuiLinearProgress-bar': {
                      borderRadius: 6,
                      background: 'linear-gradient(90deg, #4caf50 0%, #ff9800 50%, #f44336 100%)',
                    },
                  }}
                />
                <Box display="flex" justifyContent="space-between" mt={1}>
                  <Typography variant="caption" color="text.secondary">0 mph</Typography>
                  <Typography variant="caption" color="text.secondary">80 mph</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Warning History */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom fontWeight={600}>
                <Warning sx={{ mr: 0.5, verticalAlign: 'middle', color: 'warning.main' }} /> Recent Warnings
              </Typography>
              <Divider sx={{ mb: 2 }} />
              {(factors || []).filter((f) => (f.score ?? 0) > 60).length > 0 ? (
                <Grid container spacing={1.5}>
                  {(factors || []).filter((f) => (f.score ?? 0) > 60).map((factor, i) => (
                    <Grid item xs={12} sm={6} md={4} key={factor.name}>
                      <Paper
                        sx={{
                          p: 1.5, borderRadius: 2,
                          bgcolor: (factor.score ?? 0) > 75 ? 'rgba(244,67,54,0.08)' : 'rgba(255,152,0,0.08)',
                          border: `1px solid ${(factor.score ?? 0) > 75 ? '#f4433630' : '#ff980030'}`,
                        }}
                      >
                        <Box display="flex" alignItems="center" gap={1}>
                          <Warning sx={{ color: (factor.score ?? 0) > 75 ? '#f44336' : '#ff9800', fontSize: 20 }} />
                          <Box>
                            <Typography variant="body2" fontWeight={600}>{factor.name}</Typography>
                            <Typography variant="caption" color="text.secondary">{factor.description}</Typography>
                          </Box>
                        </Box>
                      </Paper>
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Paper sx={{ p: 3, textAlign: 'center', bgcolor: '#0a1628', border: '1px dashed #1e3048' }}>
                  <Typography color="success.main" fontWeight={600}>No active warnings</Typography>
                  <Typography variant="caption" color="text.secondary">All risk factors are within safe levels</Typography>
                </Paper>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default RiskMonitor;
