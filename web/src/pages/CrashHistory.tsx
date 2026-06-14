import React, { useEffect, useState, useCallback } from 'react';
import {
  Grid, Card, CardContent, Typography, Box, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, Chip, Divider, Skeleton, IconButton,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  ToggleButton, ToggleButtonGroup, Paper,
} from '@mui/material';
import {
  Warning, Close, CheckCircle, Cancel, MapOutlined,
  Speed, AccessTime, Info,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import Map from '../components/Map';
import { crashApi } from '../services/api';
import type { CrashEvent } from '../types';

const severityColors: Record<string, string> = {
  minor: '#ff9800',
  moderate: '#ff5722',
  severe: '#f44336',
  critical: '#d50000',
};

const CrashHistory: React.FC = () => {
  const [events, setEvents] = useState<CrashEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<CrashEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [view, setView] = useState<'list' | 'table'>('list');

  const fetchEvents = useCallback(async () => {
    try {
      const result = await crashApi.getCrashEvents(page, 20);
      setEvents(Array.isArray(result) ? result : []);
      setTotalPages(1);
    } catch (error) {
      console.error('Failed to load crash events:', error);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleConfirm = async (id: string, confirmed: boolean) => {
    try {
      const updated = await crashApi.confirmCrash(id, confirmed);
      setEvents((prev) => prev.map((e) => (e.id === id ? updated : e)));
      if (selectedEvent?.id === id) setSelectedEvent(updated);
    } catch (error) {
      console.error('Failed to confirm crash:', error);
    }
  };

  const handleFalsePositive = async (id: string, isFalsePositive: boolean) => {
    try {
      const updated = await crashApi.setFalsePositive(id, isFalsePositive);
      setEvents((prev) => prev.map((e) => (e.id === id ? updated : e)));
      if (selectedEvent?.id === id) setSelectedEvent(updated);
    } catch (error) {
      console.error('Failed to update false positive:', error);
    }
  };

  if (loading) {
    return (
      <Box>
        <Skeleton variant="text" width={200} height={40} sx={{ mb: 2 }} />
        <Grid container spacing={3}>
          {[1, 2, 3].map((i) => (
            <Grid item xs={12} key={i}>
              <Skeleton variant="rounded" height={100} sx={{ borderRadius: 2 }} />
            </Grid>
          ))}
        </Grid>
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4" fontWeight={700}>Crash History</Typography>
          <Typography variant="body2" color="text.secondary">
            {events.length} recorded incidents
          </Typography>
        </Box>
        <ToggleButtonGroup
          value={view}
          exclusive
          onChange={(_, v) => v && setView(v)}
          size="small"
        >
          <ToggleButton value="list">List</ToggleButton>
          <ToggleButton value="table">Table</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {events.length === 0 ? (
        <Card>
          <CardContent>
            <Box textAlign="center" py={6}>
              <CheckCircle sx={{ fontSize: 64, color: 'success.main', mb: 2 }} />
              <Typography variant="h5" fontWeight={600} color="success.main">
                No Crash Events
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={1}>
                No crash events have been recorded. Keep driving safely!
              </Typography>
            </Box>
          </CardContent>
        </Card>
      ) : view === 'list' ? (
        <Box display="flex" flexDirection="column" gap={2}>
          {events.map((event, i) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card
                sx={{ cursor: 'pointer', '&:hover': { borderColor: '#2a4a6b' } }}
                onClick={() => setSelectedEvent(event)}
              >
                <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                  <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                    <Box display="flex" gap={2} alignItems="flex-start">
                      <Box
                        sx={{
                          width: 48, height: 48, borderRadius: 2,
                          bgcolor: `${severityColors[event.severity]}15`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        <Warning sx={{ color: severityColors[event.severity], fontSize: 28 }} />
                      </Box>
                      <Box>
                        <Box display="flex" alignItems="center" gap={1} mb={0.5}>
                          <Typography variant="body1" fontWeight={600}>
                            {event.severity.charAt(0).toUpperCase() + event.severity.slice(1)} Impact Event
                          </Typography>
                          <Chip
                            size="small"
                            label={event.severity}
                            sx={{
                              height: 22, fontSize: '0.65rem',
                              bgcolor: `${severityColors[event.severity]}20`,
                              color: severityColors[event.severity],
                              fontWeight: 600,
                            }}
                          />
                        </Box>
                        <Box display="flex" gap={1} flexWrap="wrap">
                          <Chip size="small" icon={<AccessTime sx={{ fontSize: 12 }} />}
                            label={event.timestamp && !isNaN(new Date(event.timestamp).getTime()) ? format(new Date(event.timestamp), 'MMM dd, yyyy HH:mm') : 'N/A'}
                            sx={{ height: 22, fontSize: '0.7rem' }} />
                          <Chip size="small" icon={<Speed sx={{ fontSize: 12 }} />}
                            label={`${(event.impactForce ?? 0).toFixed(1)}g`}
                            sx={{ height: 22, fontSize: '0.7rem' }} />
                          <Chip size="small" icon={<MapOutlined sx={{ fontSize: 12 }} />}
                            label={`${(event.latitude ?? 0).toFixed(4)}, ${(event.longitude ?? 0).toFixed(4)}`}
                            sx={{ height: 22, fontSize: '0.7rem' }} />
                        </Box>
                        {event.aiSummary && (
                          <Typography variant="body2" color="text.secondary" mt={1} sx={{ maxWidth: 600 }}>
                            {event.aiSummary.substring(0, 150)}...
                          </Typography>
                        )}
                      </Box>
                    </Box>
                    <Chip
                      size="small"
                      label={event.isConfirmed ? 'Confirmed' : event.isFalsePositive ? 'False +' : 'Pending'}
                      color={event.isConfirmed ? 'error' : event.isFalsePositive ? 'success' : 'warning'}
                      sx={{ fontWeight: 600 }}
                    />
                  </Box>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </Box>
      ) : (
        <TableContainer component={Card}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Severity</TableCell>
                <TableCell>Impact Force</TableCell>
                <TableCell>Location</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {events.map((event) => (
                <TableRow
                  key={event.id}
                  hover
                  sx={{ cursor: 'pointer' }}
                  onClick={() => setSelectedEvent(event)}
                >
                  <TableCell>{event.timestamp && !isNaN(new Date(event.timestamp).getTime()) ? format(new Date(event.timestamp), 'MMM dd, yyyy HH:mm') : 'N/A'}</TableCell>
                  <TableCell>
                    <Chip size="small" label={event.severity}
                      sx={{ bgcolor: `${severityColors[event.severity]}20`, color: severityColors[event.severity] }} />
                  </TableCell>
                  <TableCell>{(event.impactForce ?? 0).toFixed(1)}g</TableCell>
                  <TableCell>{(event.latitude ?? 0).toFixed(4)}, {(event.longitude ?? 0).toFixed(4)}</TableCell>
                  <TableCell>
                    <Chip size="small"
                      label={event.isConfirmed ? 'Confirmed' : event.isFalsePositive ? 'False +' : 'Pending'}
                      color={event.isConfirmed ? 'error' : event.isFalsePositive ? 'success' : 'warning'} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Detail Dialog */}
      <Dialog
        open={!!selectedEvent}
        onClose={() => setSelectedEvent(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { bgcolor: '#111d2e', backgroundImage: 'none' } }}
      >
        {selectedEvent && (
          <>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h6" fontWeight={600}>Incident Details</Typography>
              <IconButton onClick={() => setSelectedEvent(null)}><Close /></IconButton>
            </DialogTitle>
            <DialogContent>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Map
                    center={[selectedEvent.latitude, selectedEvent.longitude]}
                    zoom={15}
                    height={250}
                    showMyLocation={false}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>Impact Details</Typography>
                  <Box display="flex" flexDirection="column" gap={1}>
                    <Box display="flex" justifyContent="space-between">
                      <Typography variant="body2">Severity</Typography>
                      <Chip size="small" label={selectedEvent.severity}
                        sx={{ bgcolor: `${severityColors[selectedEvent.severity]}20`, color: severityColors[selectedEvent.severity] }} />
                    </Box>
                    <Box display="flex" justifyContent="space-between">
                      <Typography variant="body2">Impact Force</Typography>
                      <Typography variant="body2" fontWeight={600}>{(selectedEvent.impactForce ?? 0).toFixed(2)}g</Typography>
                    </Box>
                    <Box display="flex" justifyContent="space-between">
                      <Typography variant="body2">Timestamp</Typography>
                      <Typography variant="body2">{selectedEvent.timestamp && !isNaN(new Date(selectedEvent.timestamp).getTime()) ? format(new Date(selectedEvent.timestamp), 'PPpp') : 'N/A'}</Typography>
                    </Box>
                  </Box>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>Location</Typography>
                  <Box display="flex" flexDirection="column" gap={1}>
                    <Box display="flex" justifyContent="space-between">
                      <Typography variant="body2">Latitude</Typography>
                      <Typography variant="body2" fontWeight={600}>{(selectedEvent.latitude ?? 0).toFixed(6)}</Typography>
                    </Box>
                    <Box display="flex" justifyContent="space-between">
                      <Typography variant="body2">Longitude</Typography>
                      <Typography variant="body2" fontWeight={600}>{(selectedEvent.longitude ?? 0).toFixed(6)}</Typography>
                    </Box>
                  </Box>
                </Grid>
                {selectedEvent.aiSummary && (
                  <Grid item xs={12}>
                    <Divider sx={{ my: 1 }} />
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      <Info sx={{ fontSize: 16, mr: 0.5, verticalAlign: 'middle' }} />
                      AI-Generated Summary
                    </Typography>
                    <Paper sx={{ p: 2, bgcolor: '#0a1628', border: '1px solid #1e3048' }}>
                      <Typography variant="body2">{selectedEvent.aiSummary}</Typography>
                    </Paper>
                  </Grid>
                )}
              </Grid>
            </DialogContent>
            <DialogActions sx={{ p: 2, gap: 1 }}>
              {!selectedEvent.isConfirmed && !selectedEvent.isFalsePositive && (
                <>
                  <Button
                    variant="contained"
                    color="error"
                    startIcon={<CheckCircle />}
                    onClick={() => handleConfirm(selectedEvent.id, true)}
                  >
                    Confirm Crash
                  </Button>
                  <Button
                    variant="outlined"
                    color="success"
                    startIcon={<Cancel />}
                    onClick={() => handleFalsePositive(selectedEvent.id, true)}
                  >
                    False Positive
                  </Button>
                </>
              )}
              {selectedEvent.isConfirmed && (
                <Button
                  variant="outlined"
                  color="success"
                  onClick={() => handleFalsePositive(selectedEvent.id, true)}
                >
                  Mark as False Positive
                </Button>
              )}
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};

export default CrashHistory;
