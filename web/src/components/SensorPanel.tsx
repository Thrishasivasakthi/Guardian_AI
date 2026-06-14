import React from 'react';
import { Card, CardContent, Typography, Grid, Box, Chip } from '@mui/material';
import {
  Speed, Explore, MyLocation, BatteryFull, SignalCellular4Bar,
  TrendingUp, TrendingDown, Minimize,
} from '@mui/icons-material';
import { motion } from 'framer-motion';

interface SensorPanelProps {
  speed: number;
  heading: number;
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number;
  accelerometer: { x: number; y: number; z: number };
  gyroscope: { x: number; y: number; z: number };
  batteryLevel?: number;
}

const SensorPanel: React.FC<SensorPanelProps> = ({
  speed, heading, latitude, longitude, accuracy, altitude,
  accelerometer, gyroscope, batteryLevel,
}) => {
  const getDirection = (deg: number): string => {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return dirs[Math.round(deg / 45) % 8];
  };

  const items = [
    { icon: <Speed />, label: 'Speed', value: `${(speed * 0.621371).toFixed(1)} mph`, color: speed > 80 ? '#f44336' : speed > 60 ? '#ff9800' : '#4caf50' },
    { icon: <Explore />, label: 'Heading', value: `${Math.round(heading)}° ${getDirection(heading)}`, color: '#1e88e5' },
    { icon: <MyLocation />, label: 'GPS Accuracy', value: `${accuracy.toFixed(1)}m`, color: accuracy > 50 ? '#ff9800' : '#4caf50' },
    { icon: <SignalCellular4Bar />, label: 'Altitude', value: `${altitude.toFixed(0)}m`, color: '#9c27b0' },
  ];

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Speed color="primary" /> Live Sensor Data
        </Typography>
        <Grid container spacing={2}>
          {items.map((item, i) => (
            <Grid item xs={6} key={item.label}>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: 'rgba(30,136,229,0.05)',
                    border: '1px solid #1e3048',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  <Box sx={{ color: item.color }}>{item.icon}</Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">{item.label}</Typography>
                    <Typography variant="body2" fontWeight={600}>{item.value}</Typography>
                  </Box>
                </Box>
              </motion.div>
            </Grid>
          ))}
        </Grid>

        <Box mt={2}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Accelerometer (m/s²)
          </Typography>
          <Box display="flex" gap={1} flexWrap="wrap">
            {(['x', 'y', 'z'] as const).map((axis) => (
              <Chip
                key={axis}
                label={`${axis.toUpperCase()}: ${accelerometer[axis].toFixed(2)}`}
                size="small"
                variant="outlined"
                icon={
                  Math.abs(accelerometer[axis]) > 5
                    ? <TrendingUp sx={{ fontSize: 14, color: '#ff9800' }} />
                    : <Minimize sx={{ fontSize: 14 }} />
                }
              />
            ))}
          </Box>
        </Box>

        <Box mt={1.5}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Gyroscope (°/s)
          </Typography>
          <Box display="flex" gap={1} flexWrap="wrap">
            {(['x', 'y', 'z'] as const).map((axis) => (
              <Chip
                key={axis}
                label={`${axis.toUpperCase()}: ${gyroscope[axis].toFixed(1)}`}
                size="small"
                variant="outlined"
              />
            ))}
          </Box>
        </Box>

        <Box mt={1.5} display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="caption" color="text.secondary">
            {latitude.toFixed(6)}, {longitude.toFixed(6)}
          </Typography>
          {batteryLevel !== undefined && (
            <Chip
              icon={<BatteryFull sx={{ fontSize: 14, color: batteryLevel > 20 ? '#4caf50' : '#f44336' }} />}
              label={`${batteryLevel}%`}
              size="small"
              variant="outlined"
            />
          )}
        </Box>
      </CardContent>
    </Card>
  );
};

export default SensorPanel;
