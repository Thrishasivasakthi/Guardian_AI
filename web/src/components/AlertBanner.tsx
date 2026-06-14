import React from 'react';
import { Box, Typography, IconButton, Paper, Chip } from '@mui/material';
import { Close, NotificationsActive } from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { useAlerts } from '../context/AlertContext';

const severityConfig: Record<string, { color: string; gradient: string; glow: string }> = {
  critical: { color: '#ff4757', gradient: 'linear-gradient(135deg, rgba(255,71,87,0.15) 0%, rgba(255,71,87,0.03) 100%)', glow: 'rgba(255,71,87,0.3)' },
  high: { color: '#ff6d00', gradient: 'linear-gradient(135deg, rgba(255,109,0,0.15) 0%, rgba(255,109,0,0.03) 100%)', glow: 'rgba(255,109,0,0.3)' },
  medium: { color: '#ffab00', gradient: 'linear-gradient(135deg, rgba(255,171,0,0.15) 0%, rgba(255,171,0,0.03) 100%)', glow: 'rgba(255,171,0,0.3)' },
  low: { color: '#00b4d8', gradient: 'linear-gradient(135deg, rgba(0,180,216,0.15) 0%, rgba(0,180,216,0.03) 100%)', glow: 'rgba(0,180,216,0.3)' },
};

const AlertBanner: React.FC = () => {
  const { latestAlert, acknowledgeAlert } = useAlerts();
  const [dismissed, setDismissed] = React.useState<string[]>([]);

  if (!latestAlert || dismissed.includes(latestAlert.id)) return null;

  const config = severityConfig[latestAlert.severity] || severityConfig.low;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Paper
          sx={{
            p: 2,
            mb: 3,
            background: config.gradient,
            border: `1px solid ${config.color}30`,
            borderRadius: 3,
            backdropFilter: 'blur(10px)',
            boxShadow: `0 4px 20px ${config.glow}`,
          }}
        >
          <Box display="flex" alignItems="center" gap={1.5}>
            <Box sx={{
              color: config.color,
              display: 'flex',
              filter: `drop-shadow(0 0 8px ${config.glow})`,
              animation: 'pulse 1.5s infinite',
              '@keyframes pulse': {
                '0%, 100%': { opacity: 1 },
                '50%': { opacity: 0.6 },
              },
            }}>
              <NotificationsActive />
            </Box>
            <Chip
              label={latestAlert.severity.toUpperCase()}
              size="small"
              sx={{
                background: `linear-gradient(135deg, ${config.color}, ${config.color}cc)`,
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.65rem',
                height: 22,
                boxShadow: `0 2px 8px ${config.glow}`,
              }}
            />
            <Typography variant="body2" sx={{ flex: 1, fontWeight: 500, color: '#e8eaf6' }}>
              {latestAlert.message}
            </Typography>
            <Typography variant="caption" sx={{ color: '#5c6bc0', whiteSpace: 'nowrap' }}>
              {new Date(latestAlert.timestamp).toLocaleTimeString()}
            </Typography>
            <IconButton
              size="small"
              onClick={() => {
                acknowledgeAlert(latestAlert.id);
                setDismissed((prev) => [...prev, latestAlert.id]);
              }}
              sx={{ color: '#5c6bc0', '&:hover': { color: '#7986cb' } }}
            >
              <Close fontSize="small" />
            </IconButton>
          </Box>
        </Paper>
      </motion.div>
    </AnimatePresence>
  );
};

export default AlertBanner;
