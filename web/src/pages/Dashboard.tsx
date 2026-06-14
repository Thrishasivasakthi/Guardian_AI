import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Grid, Card, CardContent, Typography, Box, Button, Skeleton,
  Chip, IconButton, Paper,
} from '@mui/material';
import {
  EmergencyShare, Speed, Warning, TrendingUp, CalendarToday,
  NotificationsActive, LocationOn, Refresh,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import RiskGauge from '../components/RiskGauge';
import Map from '../components/Map';
import IncidentCard from '../components/IncidentCard';
import DriverScoreCard from '../components/DriverScoreCard';
import AlertBanner from '../components/AlertBanner';
import { dashboardApi } from '../services/api';
import { useSensorData } from '../hooks/useSensorData';
import type { DashboardStats, DriverScore } from '../types';

const statCardConfigs = [
  { label: 'Current Risk', suffix: '/100', icon: <Speed />, gradient: 'linear-gradient(135deg, rgba(255,71,87,0.15) 0%, rgba(255,71,87,0.03) 100%)', borderColor: 'rgba(255,71,87,0.2)', glowColor: 'rgba(255,71,87,0.15)' },
  { label: 'Driver Score', suffix: '', icon: <TrendingUp />, gradient: 'linear-gradient(135deg, rgba(0,230,118,0.15) 0%, rgba(0,230,118,0.03) 100%)', borderColor: 'rgba(0,230,118,0.2)', glowColor: 'rgba(0,230,118,0.15)' },
  { label: 'Active Alerts', suffix: '', icon: <NotificationsActive />, gradient: 'linear-gradient(135deg, rgba(255,171,0,0.15) 0%, rgba(255,171,0,0.03) 100%)', borderColor: 'rgba(255,171,0,0.2)', glowColor: 'rgba(255,171,0,0.15)' },
  { label: 'Days Safe', suffix: ' days', icon: <CalendarToday />, gradient: 'linear-gradient(135deg, rgba(0,180,216,0.15) 0%, rgba(0,180,216,0.03) 100%)', borderColor: 'rgba(0,180,216,0.2)', glowColor: 'rgba(0,180,216,0.15)' },
];

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [driverScore, setDriverScore] = useState<DriverScore | null>(null);
  const [loading, setLoading] = useState(true);
  const { speed, gps, startCollecting, isCollecting } = useSensorData();

  const fetchData = useCallback(async () => {
    try {
      const [dashStats, score] = await Promise.all([
        dashboardApi.getDashboardStats(),
        dashboardApi.getDriverScore(),
      ]);
      setStats(dashStats);
      setDriverScore(score);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    if (!isCollecting) startCollecting();
  }, [fetchData, isCollecting, startCollecting]);

  if (loading) {
    return (
      <Grid container spacing={3}>
        {[1, 2, 3, 4].map((i) => (
          <Grid item xs={12} md={6} key={i}>
            <Skeleton variant="rounded" height={200} sx={{ borderRadius: 5 }} />
          </Grid>
        ))}
      </Grid>
    );
  }

  const statValues = [
    { value: stats?.averageRiskScore ?? 0, color: (stats?.averageRiskScore ?? 0) > 50 ? '#ff4757' : '#00e676', action: () => navigate('/risk-monitor') },
    { value: driverScore?.overallScore ?? 0, color: (driverScore?.overallScore ?? 0) >= 70 ? '#00e676' : '#ffab00', action: undefined },
    { value: stats?.activeAlerts ?? 0, color: (stats?.activeAlerts ?? 0) > 0 ? '#ff4757' : '#00e676', action: undefined },
    { value: stats?.daysWithoutIncident ?? 0, color: '#00b4d8', action: undefined },
  ];

  return (
    <Box>
      <AlertBanner />

      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h4" fontWeight={800} sx={{
            background: 'linear-gradient(135deg, #e8eaf6, #7986cb)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            Dashboard
          </Typography>
          <Typography variant="body2" sx={{ color: '#5c6bc0', mt: 0.5 }}>
            Real-time safety monitoring and insights
          </Typography>
        </Box>
        <IconButton onClick={fetchData} sx={{
          color: '#7986cb',
          border: '1px solid rgba(100,130,255,0.1)',
          borderRadius: 3,
          '&:hover': { borderColor: '#00b4d8', color: '#00b4d8' },
        }}>
          <Refresh />
        </IconButton>
      </Box>

      <Grid container spacing={3}>
        {/* Quick Stats Row */}
        <Grid item xs={12}>
          <Grid container spacing={2.5}>
            {statCardConfigs.map((config, i) => {
              const stat = statValues[i];
              return (
                <Grid item xs={6} md={3} key={config.label}>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1, duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                  >
                    <Card
                      sx={{
                        cursor: stat.action ? 'pointer' : 'default',
                        background: config.gradient,
                        borderColor: config.borderColor,
                        '&:hover': {
                          transform: 'translateY(-4px)',
                          boxShadow: `0 12px 40px ${config.glowColor}`,
                          borderColor: `${config.color}60`,
                        },
                      }}
                      onClick={stat.action}
                    >
                      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                        <Box display="flex" alignItems="center" gap={1} mb={1}>
                          <Box sx={{
                            color: stat.color,
                            display: 'flex',
                            filter: `drop-shadow(0 0 8px ${config.glowColor})`,
                          }}>
                            {config.icon}
                          </Box>
                          <Typography variant="caption" sx={{ color: '#7986cb', fontWeight: 500, fontSize: '0.7rem', letterSpacing: '0.05em' }}>
                            {config.label}
                          </Typography>
                        </Box>
                        <Typography variant="h3" fontWeight={800} sx={{
                          color: stat.color,
                          textShadow: `0 0 20px ${config.glowColor}`,
                          fontSize: { xs: '1.8rem', md: '2.2rem' },
                        }}>
                          {stat.value}{stat.suffix}
                        </Typography>
                      </CardContent>
                    </Card>
                  </motion.div>
                </Grid>
              );
            })}
          </Grid>
        </Grid>

        {/* Risk Gauge + Map */}
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom fontWeight={700} sx={{ color: '#e8eaf6' }}>
                Live Risk Assessment
              </Typography>
              <Box display="flex" justifyContent="center" py={2}>
                <RiskGauge score={stats?.averageRiskScore ?? 0} size={200} />
              </Box>
              {stats?.riskTrend && Array.isArray(stats.riskTrend) && stats.riskTrend.length > 0 && (
                <Box mt={2}>
                  <Typography variant="caption" sx={{ color: '#5c6bc0', fontWeight: 500 }}>
                    Risk Trend (24h)
                  </Typography>
                  <ResponsiveContainer width="100%" height={80}>
                    <AreaChart data={stats.riskTrend}>
                      <defs>
                        <linearGradient id="riskGradDash" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#00b4d8" stopOpacity={0.4} />
                          <stop offset="100%" stopColor="#00b4d8" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" hide />
                      <YAxis hide domain={[0, 100]} />
                      <Tooltip
                        contentStyle={{
                          background: 'rgba(12,16,40,0.95)',
                          border: '1px solid rgba(0,180,216,0.2)',
                          borderRadius: 12,
                          backdropFilter: 'blur(10px)',
                          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                        }}
                        labelStyle={{ color: '#7986cb' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="score"
                        stroke="#00b4d8"
                        fill="url(#riskGradDash)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Map */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="h6" fontWeight={700} sx={{ color: '#e8eaf6' }}>
                  <LocationOn sx={{ mr: 0.5, verticalAlign: 'middle', color: '#00b4d8' }} />
                  Live Location
                </Typography>
                <Chip
                  size="small"
                  label={isCollecting ? 'Tracking Active' : 'Tracking Off'}
                  icon={<LocationOn sx={{ fontSize: 14 }} />}
                  sx={{
                    bgcolor: isCollecting ? 'rgba(0,230,118,0.12)' : 'rgba(100,130,255,0.06)',
                    color: isCollecting ? '#00e676' : '#7986cb',
                    fontWeight: 600,
                    border: `1px solid ${isCollecting ? 'rgba(0,230,118,0.2)' : 'rgba(100,130,255,0.08)'}`,
                  }}
                />
              </Box>
              <Box sx={{ borderRadius: 3, overflow: 'hidden', border: '1px solid rgba(100,130,255,0.08)' }}>
                <Map
                  center={gps ? [gps.latitude, gps.longitude] : [37.7749, -122.4194]}
                  zoom={15}
                  height={350}
                  showMyLocation
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Incidents */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6" fontWeight={700} sx={{ color: '#e8eaf6' }}>
                  <Warning sx={{ mr: 0.5, verticalAlign: 'middle', color: '#ffab00' }} />
                  Recent Incidents
                </Typography>
                <Button size="small" onClick={() => navigate('/crash-history')} sx={{ color: '#00b4d8' }}>
                  View All
                </Button>
              </Box>
              {stats?.recentIncidents && Array.isArray(stats.recentIncidents) && stats.recentIncidents.length > 0 ? (
                <Box display="flex" flexDirection="column" gap={1.5}>
                  {stats.recentIncidents.slice(0, 4).map((incident, i) => (
                    <IncidentCard
                      key={incident.id}
                      incident={incident}
                      index={i}
                      onClick={() => navigate('/crash-history')}
                    />
                  ))}
                </Box>
              ) : (
                <Paper sx={{
                  p: 4,
                  textAlign: 'center',
                  background: 'linear-gradient(135deg, rgba(0,230,118,0.06) 0%, rgba(0,230,118,0.01) 100%)',
                  border: '1px dashed rgba(0,230,118,0.2)',
                  borderRadius: 3,
                }}>
                  <Typography color="success.main" fontWeight={700} sx={{ textShadow: '0 0 20px rgba(0,230,118,0.3)' }}>
                    No recent incidents
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#5c6bc0' }}>
                    Keep driving safely!
                  </Typography>
                </Paper>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Driver Score + Quick Actions */}
        <Grid item xs={12} md={6}>
          <Box display="flex" flexDirection="column" gap={3}>
            {driverScore && <DriverScoreCard score={driverScore} />}

            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight={700} gutterBottom sx={{ color: '#e8eaf6' }}>
                  Quick Actions
                </Typography>
                <Grid container spacing={1.5}>
                  <Grid item xs={6}>
                    <Button
                      fullWidth
                      variant="contained"
                      color="error"
                      size="large"
                      startIcon={<EmergencyShare />}
                      onClick={() => {
                        if (gps) {
                          navigate('/emergency', { state: { trigger: true, lat: gps.latitude, lng: gps.longitude } });
                        } else {
                          navigate('/emergency');
                        }
                      }}
                      sx={{ py: 2, borderRadius: 3, fontWeight: 700, fontSize: '0.95rem' }}
                    >
                      SOS Emergency
                    </Button>
                  </Grid>
                  <Grid item xs={6}>
                    <Button
                      fullWidth
                      variant="outlined"
                      size="large"
                      startIcon={<Speed />}
                      onClick={() => navigate('/risk-monitor')}
                      sx={{ py: 2, borderRadius: 3 }}
                    >
                      Risk Monitor
                    </Button>
                  </Grid>
                  <Grid item xs={6}>
                    <Button
                      fullWidth
                      variant="outlined"
                      size="large"
                      startIcon={<Warning />}
                      onClick={() => navigate('/witness')}
                      sx={{ py: 2, borderRadius: 3 }}
                    >
                      Witness Mode
                    </Button>
                  </Grid>
                  <Grid item xs={6}>
                    <Button
                      fullWidth
                      variant="outlined"
                      size="large"
                      startIcon={<TrendingUp />}
                      onClick={() => navigate('/analytics')}
                      sx={{ py: 2, borderRadius: 3 }}
                    >
                      Analytics
                    </Button>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
