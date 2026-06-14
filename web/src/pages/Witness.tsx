import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  Grid, Card, CardContent, Typography, Box, Button, Chip,
  Skeleton, Divider, Paper, IconButton, LinearProgress,
} from '@mui/material';
import {
  FiberManualRecord, Stop, Mic, MicOff, Transcribe,
  History, SmartToy,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { witnessApi } from '../services/api';
import type { WitnessRecording } from '../types';

const Witness: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordings, setRecordings] = useState<WitnessRecording[]>([]);
  const [selectedRecording, setSelectedRecording] = useState<WitnessRecording | null>(null);
  const [loading, setLoading] = useState(true);
  const [recordingTime, setRecordingTime] = useState(0);
  const [currentRecordingId, setCurrentRecordingId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const fetchRecordings = useCallback(async () => {
    try {
      const data = await witnessApi.getTranscriptions();
      setRecordings(data);
    } catch (error) {
      console.error('Failed to load recordings:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecordings();
  }, [fetchRecordings]);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = window.setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingTime(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const handleStartRecording = async () => {
    try {
      const recording = await witnessApi.startRecording();
      setCurrentRecordingId(recording.id);
      setIsRecording(true);
    } catch (error) {
      console.error('Failed to start recording:', error);
    }
  };

  const handleStopRecording = async () => {
    if (!currentRecordingId) return;
    try {
      const recording = await witnessApi.stopRecording(currentRecordingId);
      setIsRecording(false);
      setCurrentRecordingId(null);
      setRecordings((prev) => [recording, ...prev]);
      setSelectedRecording(recording);
    } catch (error) {
      console.error('Failed to stop recording:', error);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <Box>
        <Skeleton variant="text" width={200} height={40} sx={{ mb: 2 }} />
        <Grid container spacing={3}>
          <Grid item xs={12} md={4}><Skeleton variant="rounded" height={300} sx={{ borderRadius: 2 }} /></Grid>
          <Grid item xs={12} md={8}><Skeleton variant="rounded" height={300} sx={{ borderRadius: 2 }} /></Grid>
        </Grid>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} mb={1}>Witness Mode</Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Record audio, transcribe, and generate AI summaries for incident documentation
      </Typography>

      <Grid container spacing={3}>
        {/* Recording Interface */}
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>Audio Recording</Typography>
              <Box display="flex" flexDirection="column" alignItems="center" py={4} gap={3}>
                <motion.div
                  animate={isRecording ? { scale: [1, 1.1, 1] } : {}}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                >
                  <Box
                    sx={{
                      width: 120, height: 120, borderRadius: '50%',
                      border: `4px solid ${isRecording ? '#f44336' : '#1e3048'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      bgcolor: isRecording ? 'rgba(244,67,54,0.1)' : 'transparent',
                    }}
                  >
                    {isRecording ? (
                      <FiberManualRecord sx={{ fontSize: 48, color: '#f44336' }} />
                    ) : (
                      <Mic sx={{ fontSize: 48, color: 'text.secondary' }} />
                    )}
                  </Box>
                </motion.div>

                {isRecording && (
                  <Box textAlign="center">
                    <Typography variant="h3" fontWeight={700} color="error.main" fontFamily="monospace">
                      {formatTime(recordingTime)}
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={(recordingTime % 60) * (100 / 60)}
                      sx={{
                        width: 200, height: 4, borderRadius: 2, mt: 1,
                        bgcolor: '#1e3048',
                        '& .MuiLinearProgress-bar': { borderRadius: 2, bgcolor: '#f44336' },
                      }}
                    />
                  </Box>
                )}

                <Box display="flex" gap={2}>
                  {!isRecording ? (
                    <Button
                      variant="contained"
                      color="error"
                      size="large"
                      startIcon={<FiberManualRecord />}
                      onClick={handleStartRecording}
                      sx={{ px: 4, borderRadius: 3 }}
                    >
                      Record
                    </Button>
                  ) : (
                    <Button
                      variant="contained"
                      size="large"
                      startIcon={<Stop />}
                      onClick={handleStopRecording}
                      sx={{ px: 4, borderRadius: 3, bgcolor: '#546e7a' }}
                    >
                      Stop
                    </Button>
                  )}
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Transcription / Details */}
        <Grid item xs={12} md={8}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                <Transcribe sx={{ mr: 0.5, verticalAlign: 'middle' }} />
                {selectedRecording ? 'Recording Details' : 'Select a Recording'}
              </Typography>
              <Divider sx={{ mb: 2 }} />

              {selectedRecording ? (
                <Box display="flex" flexDirection="column" gap={2}>
                  <Box display="flex" gap={1} flexWrap="wrap">
                    <Chip
                      size="small"
                      label={selectedRecording.status}
                      color={selectedRecording.status === 'completed' ? 'success' : selectedRecording.status === 'recording' ? 'error' : 'default'}
                    />
                    <Chip size="small" label={selectedRecording.duration ?? 0} />
                    <Chip size="small" label={selectedRecording.startedAt && !isNaN(new Date(selectedRecording.startedAt).getTime()) ? format(new Date(selectedRecording.startedAt), 'MMM dd, HH:mm') : 'N/A'} />
                  </Box>

                  {selectedRecording.transcription && (
                    <Box>
                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>Transcription</Typography>
                      <Paper sx={{ p: 2, bgcolor: '#0a1628', border: '1px solid #1e3048', maxHeight: 250, overflow: 'auto' }}>
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                          {selectedRecording.transcription}
                        </Typography>
                      </Paper>
                    </Box>
                  )}

                  {selectedRecording.aiSummary && (
                    <Box>
                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                        <SmartToy sx={{ fontSize: 16, mr: 0.5, verticalAlign: 'middle' }} />
                        AI Summary
                      </Typography>
                      <Paper sx={{ p: 2, bgcolor: '#0a1628', border: '1px solid #1e3048' }}>
                        <Typography variant="body2">{selectedRecording.aiSummary}</Typography>
                      </Paper>
                    </Box>
                  )}

                  {selectedRecording.status === 'processing' && (
                    <Box textAlign="center" py={4}>
                      <LinearProgress sx={{ mb: 2 }} />
                      <Typography variant="body2" color="text.secondary">
                        Processing transcription...
                      </Typography>
                    </Box>
                  )}
                </Box>
              ) : (
                <Box textAlign="center" py={6}>
                  <Transcribe sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                  <Typography variant="body2" color="text.secondary">
                    No recording selected. Start a recording or select from the history below.
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Recording History */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                <History sx={{ mr: 0.5, verticalAlign: 'middle' }} /> Recording History
              </Typography>
              <Divider sx={{ mb: 2 }} />
              {recordings.length === 0 ? (
                <Box textAlign="center" py={3}>
                  <Typography variant="body2" color="text.secondary">
                    No recordings yet. Start recording to document incidents.
                  </Typography>
                </Box>
              ) : (
                <Grid container spacing={1.5}>
                  {recordings.map((rec, i) => (
                    <Grid item xs={12} sm={6} md={4} key={rec.id}>
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                      >
                        <Paper
                          sx={{
                            p: 2, borderRadius: 2, cursor: 'pointer',
                            border: selectedRecording?.id === rec.id ? '1px solid #1e88e5' : '1px solid #1e3048',
                            '&:hover': { borderColor: '#2a4a6b' },
                            transition: 'all 0.2s',
                          }}
                          onClick={() => setSelectedRecording(rec)}
                        >
                          <Box display="flex" justifyContent="space-between" alignItems="center">
                            <Box>
                              <Typography variant="body2" fontWeight={500}>
                                {rec.startedAt && !isNaN(new Date(rec.startedAt).getTime()) ? format(new Date(rec.startedAt), 'MMM dd, yyyy HH:mm') : 'N/A'}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                Duration: {rec.duration ?? 0}s
                              </Typography>
                            </Box>
                            <Chip
                              size="small"
                              label={rec.status}
                              color={rec.status === 'completed' ? 'success' : rec.status === 'recording' ? 'error' : 'default'}
                              sx={{ height: 20, fontSize: '0.65rem' }}
                            />
                          </Box>
                          {rec.aiSummary && (
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                              {rec.aiSummary.substring(0, 80)}...
                            </Typography>
                          )}
                        </Paper>
                      </motion.div>
                    </Grid>
                  ))}
                </Grid>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Witness;
