import React, { useEffect, useState, useCallback } from 'react';
import {
  Grid, Card, CardContent, Typography, Box, Skeleton,
  ToggleButton, ToggleButtonGroup, Paper, Divider,
} from '@mui/material';
import {
  TrendingUp, Speed, Warning, Assessment, Timer,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, RadarChart, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, Radar, PieChart, Pie, AreaChart, Area,
  CartesianGrid, Legend, ComposedChart,
} from 'recharts';
import { dashboardApi } from '../services/api';
import type { AnalyticsData } from '../types';

const COLORS = ['#1e88e5', '#4caf50', '#ff9800', '#f44336', '#9c27b0', '#00bcd4'];

const Analytics: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [period, setPeriod] = useState('30d');
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const analytics = await dashboardApi.getAnalytics(period);
      setData(analytics);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading || !data) {
    return (
      <Box>
        <Skeleton variant="text" width={200} height={40} sx={{ mb: 2 }} />
        <Grid container spacing={3}>
          {[1, 2, 3, 4].map((i) => (
            <Grid item xs={12} md={6} key={i}>
              <Skeleton variant="rounded" height={300} sx={{ borderRadius: 2 }} />
            </Grid>
          ))}
        </Grid>
      </Box>
    );
  }

  const riskTrends = (data.dailyIncidents || []).map((d) => ({
    date: d.date,
    avgRisk: d.averageRiskScore ?? 0,
    maxRisk: d.averageRiskScore ?? 0,
  }));

  const incidentStats = (data.severityBreakdown || []).map((s) => ({
    type: s.severity,
    count: s.count,
  }));

  const radarData: { metric: string; value: number; benchmark: number }[] = [];

  const timeOfDayRisk = (data.peakIncidentHours || []).map((h) => ({
    hour: `${h.hour}:00`,
    risk: h.count,
  }));

  const speedDistribution = (data.riskDistribution || []).map((r) => ({
    range: r.range,
    count: r.count,
    riskLevel: r.count > 10 ? 'high' : r.count > 5 ? 'medium' : 'low',
  }));

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4" fontWeight={700}>Analytics</Typography>
          <Typography variant="body2" color="text.secondary">
            Driving behavior analysis and risk trends
          </Typography>
        </Box>
        <ToggleButtonGroup value={period} exclusive onChange={(_, v) => v && setPeriod(v)} size="small">
          <ToggleButton value="7d">7 Days</ToggleButton>
          <ToggleButton value="30d">30 Days</ToggleButton>
          <ToggleButton value="90d">90 Days</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <Grid container spacing={3}>
        {/* Risk Trends */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                <TrendingUp sx={{ mr: 0.5, verticalAlign: 'middle' }} /> Risk Trends
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={riskTrends}>
                  <defs>
                    <linearGradient id="avgGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1e88e5" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#1e88e5" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="maxGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f44336" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#f44336" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e3048" />
                  <XAxis dataKey="date" stroke="#546e7a" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} stroke="#546e7a" tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: '#1a2332', border: '1px solid #2a3a4e', borderRadius: 8 }} />
                  <Legend />
                  <Area type="monotone" dataKey="avgRisk" name="Avg Risk" stroke="#1e88e5" fill="url(#avgGrad)" strokeWidth={2} />
                  <Area type="monotone" dataKey="maxRisk" name="Max Risk" stroke="#f44336" fill="url(#maxGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Incident Stats Pie */}
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                <Warning sx={{ mr: 0.5, verticalAlign: 'middle', color: 'warning.main' }} /> Incident Types
              </Typography>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={incidentStats}
                    dataKey="count"
                    nameKey="type"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ type, count }) => `${type}: ${count}`}
                    labelLine={false}
                  >
                    {incidentStats.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1a2332', border: '1px solid #2a3a4e', borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Behavior Analysis Radar */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                <Assessment sx={{ mr: 0.5, verticalAlign: 'middle' }} /> Behavior Analysis
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#1e3048" />
                  <PolarAngleAxis dataKey="metric" tick={{ fill: '#90a4ae', fontSize: 11 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#546e7a', fontSize: 10 }} />
                  <Radar name="Your Score" dataKey="value" stroke="#1e88e5" fill="#1e88e5" fillOpacity={0.2} strokeWidth={2} />
                  <Radar name="Benchmark" dataKey="benchmark" stroke="#ff9800" fill="#ff9800" fillOpacity={0.1} strokeWidth={2} strokeDasharray="5 5" />
                  <Legend />
                  <Tooltip contentStyle={{ background: '#1a2332', border: '1px solid #2a3a4e', borderRadius: 8 }} />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Time of Day Risk */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                <Timer sx={{ mr: 0.5, verticalAlign: 'middle' }} /> Risk by Time of Day
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={timeOfDayRisk}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e3048" />
                  <XAxis dataKey="hour" stroke="#546e7a" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#546e7a" tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#1a2332', border: '1px solid #2a3a4e', borderRadius: 8 }} />
                  <Bar dataKey="risk" radius={[4, 4, 0, 0]}>
                    {timeOfDayRisk.map((entry, i) => (
                      <Cell key={i} fill={entry.risk > 70 ? '#f44336' : entry.risk > 40 ? '#ff9800' : '#4caf50'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Speed Distribution */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                <Speed sx={{ mr: 0.5, verticalAlign: 'middle' }} /> Speed Distribution
              </Typography>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={speedDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e3048" />
                  <XAxis dataKey="range" stroke="#546e7a" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#546e7a" tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#1a2332', border: '1px solid #2a3a4e', borderRadius: 8 }} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {speedDistribution.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={
                          entry.riskLevel === 'high' ? '#f44336' :
                          entry.riskLevel === 'medium' ? '#ff9800' : '#4caf50'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Weather Correlation */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>Weather Risk Correlation</Typography>
              <Box display="flex" flexDirection="column" gap={1.5} mt={2}>
                {data.averageResponseTime !== undefined && (
                  <Paper sx={{ p: 2, mb: 1.5, bgcolor: '#0a1628', border: '1px solid #1e3048', borderRadius: 2 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2" fontWeight={500}>Average Response Time</Typography>
                      <Typography variant="body2" fontWeight={600} color="primary.main">
                        {(data.averageResponseTime ?? 0).toFixed(1)} min
                      </Typography>
                    </Box>
                  </Paper>
                )}
                {data.falsePositiveRate !== undefined && (
                  <Paper sx={{ p: 2, bgcolor: '#0a1628', border: '1px solid #1e3048', borderRadius: 2 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2" fontWeight={500}>False Positive Rate</Typography>
                      <Typography variant="body2" fontWeight={600} color="warning.main">
                        {((data.falsePositiveRate ?? 0) * 100).toFixed(1)}%
                      </Typography>
                    </Box>
                  </Paper>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Analytics;
