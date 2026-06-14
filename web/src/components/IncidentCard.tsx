import React from 'react';
import { Card, CardContent, Typography, Box, Chip, IconButton } from '@mui/material';
import { Warning, AccessTime, ChevronRight } from '@mui/icons-material';
import { motion } from 'framer-motion';
import type { CrashEvent } from '../types';
import { formatDistanceToNow } from 'date-fns';

interface IncidentCardProps {
  incident: CrashEvent;
  onClick?: () => void;
  index?: number;
}

const severityConfig: Record<string, { color: string; gradient: string; glow: string }> = {
  minor: { color: '#ffab00', gradient: 'linear-gradient(135deg, rgba(255,171,0,0.12) 0%, rgba(255,171,0,0.02) 100%)', glow: 'rgba(255,171,0,0.2)' },
  moderate: { color: '#ff6d00', gradient: 'linear-gradient(135deg, rgba(255,109,0,0.12) 0%, rgba(255,109,0,0.02) 100%)', glow: 'rgba(255,109,0,0.2)' },
  severe: { color: '#ff4757', gradient: 'linear-gradient(135deg, rgba(255,71,87,0.12) 0%, rgba(255,71,87,0.02) 100%)', glow: 'rgba(255,71,87,0.2)' },
  critical: { color: '#c0392b', gradient: 'linear-gradient(135deg, rgba(192,57,43,0.12) 0%, rgba(192,57,43,0.02) 100%)', glow: 'rgba(192,57,43,0.2)' },
};

const IncidentCard: React.FC<IncidentCardProps> = ({ incident, onClick, index = 0 }) => {
  const config = severityConfig[incident.severity] || severityConfig.minor;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05, duration: 0.3 }}
    >
      <Card
        sx={{
          cursor: onClick ? 'pointer' : 'default',
          background: config.gradient,
          borderColor: `${config.color}15`,
          '&:hover': onClick ? {
            borderColor: `${config.color}40`,
            transform: 'translateY(-2px)',
            boxShadow: `0 8px 24px ${config.glow}`,
          } : {},
        }}
        onClick={onClick}
      >
        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
          <Box display="flex" alignItems="flex-start" justifyContent="space-between">
            <Box display="flex" gap={1.5} alignItems="flex-start">
              <Box
                sx={{
                  width: 42, height: 42, borderRadius: 2.5,
                  background: `linear-gradient(135deg, ${config.color}20, ${config.color}08)`,
                  border: `1px solid ${config.color}20`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: `0 0 12px ${config.glow}`,
                }}
              >
                <Warning sx={{ color: config.color, fontSize: 22 }} />
              </Box>
              <Box>
                <Typography variant="body2" fontWeight={600} sx={{ color: '#e8eaf6' }}>
                  {incident.severity.charAt(0).toUpperCase() + incident.severity.slice(1)} Impact
                </Typography>
                <Box display="flex" gap={0.8} mt={0.5} flexWrap="wrap">
                  <Chip
                    size="small"
                    label={`${(incident.impactForce ?? 0).toFixed(1)}g`}
                    sx={{
                      height: 20, fontSize: '0.7rem',
                      background: (incident.impactForce ?? 0) > 10
                        ? 'linear-gradient(135deg, rgba(255,71,87,0.15), rgba(255,71,87,0.05))'
                        : 'linear-gradient(135deg, rgba(255,171,0,0.15), rgba(255,171,0,0.05))',
                      color: (incident.impactForce ?? 0) > 10 ? '#ff4757' : '#ffab00',
                      border: `1px solid ${(incident.impactForce ?? 0) > 10 ? 'rgba(255,71,87,0.2)' : 'rgba(255,171,0,0.2)'}`,
                    }}
                  />
                  <Chip
                    size="small"
                    icon={<AccessTime sx={{ fontSize: 12, color: '#5c6bc0' }} />}
                    label={incident.timestamp && !isNaN(new Date(incident.timestamp).getTime()) ? formatDistanceToNow(new Date(incident.timestamp), { addSuffix: true }) : 'N/A'}
                    sx={{ height: 20, fontSize: '0.7rem', bgcolor: 'rgba(100,130,255,0.04)', color: '#7986cb' }}
                  />
                </Box>
                {incident.aiSummary && (
                  <Typography variant="caption" sx={{ color: '#5c6bc0', display: 'block', mt: 0.5, maxWidth: 300 }}>
                    {incident.aiSummary.substring(0, 100)}...
                  </Typography>
                )}
              </Box>
            </Box>
            <Box display="flex" alignItems="center" gap={0.5}>
              <Chip
                size="small"
                label={incident.isConfirmed ? 'Confirmed' : incident.isFalsePositive ? 'False Positive' : 'Pending'}
                sx={{
                  height: 22,
                  fontSize: '0.65rem',
                  fontWeight: 600,
                  background: incident.isConfirmed
                    ? 'linear-gradient(135deg, rgba(255,71,87,0.15), rgba(255,71,87,0.05))'
                    : incident.isFalsePositive
                    ? 'linear-gradient(135deg, rgba(0,230,118,0.15), rgba(0,230,118,0.05))'
                    : 'linear-gradient(135deg, rgba(255,171,0,0.15), rgba(255,171,0,0.05))',
                  color: incident.isConfirmed ? '#ff4757' : incident.isFalsePositive ? '#00e676' : '#ffab00',
                  border: `1px solid ${incident.isConfirmed ? 'rgba(255,71,87,0.2)' : incident.isFalsePositive ? 'rgba(0,230,118,0.2)' : 'rgba(255,171,0,0.2)'}`,
                }}
              />
              {onClick && <IconButton size="small" sx={{ color: '#5c6bc0' }}><ChevronRight /></IconButton>}
            </Box>
          </Box>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default IncidentCard;
