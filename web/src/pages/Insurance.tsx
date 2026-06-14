import React, { useEffect, useState, useCallback } from 'react';
import {
  Grid, Card, CardContent, Typography, Box, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Chip, Skeleton, Divider,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Alert, Paper, Snackbar,
} from '@mui/material';
import {
  Assessment, Download, Send, Add, Visibility, CheckCircle,
  Pending, Error as ErrorIcon,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { insuranceApi, crashApi } from '../services/api';
import type { InsuranceReport, CrashEvent } from '../types';

const statusConfig: Record<string, { color: string; icon: React.ReactElement; label: string }> = {
  draft: { color: '#90a4ae', icon: <Pending />, label: 'Draft' },
  generated: { color: '#1e88e5', icon: <Assessment />, label: 'Generated' },
  submitted: { color: '#ff9800', icon: <Send />, label: 'Submitted' },
  processed: { color: '#4caf50', icon: <CheckCircle />, label: 'Processed' },
  rejected: { color: '#f44336', icon: <ErrorIcon />, label: 'Rejected' },
};

const Insurance: React.FC = () => {
  const [reports, setReports] = useState<InsuranceReport[]>([]);
  const [crashEvents, setCrashEvents] = useState<CrashEvent[]>([]);
  const [selectedReport, setSelectedReport] = useState<InsuranceReport | null>(null);
  const [generateDialog, setGenerateDialog] = useState(false);
  const [selectedCrashId, setSelectedCrashId] = useState('');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [snackbar, setSnackbar] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [reportsResult, eventsResult] = await Promise.all([
        insuranceApi.getReports(),
        crashApi.getCrashEvents(1, 50),
      ]);
      setReports(Array.isArray(reportsResult) ? reportsResult : []);
      setCrashEvents(Array.isArray(eventsResult) ? eventsResult : []);
    } catch (error) {
      console.error('Failed to load insurance data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleGenerate = async () => {
    if (!selectedCrashId) return;
    setGenerating(true);
    try {
      const report = await insuranceApi.generateReport(selectedCrashId);
      setReports((prev) => [report, ...prev]);
      setGenerateDialog(false);
      setSelectedCrashId('');
      setSnackbar('Report generated successfully');
    } catch (error) {
      setSnackbar('Failed to generate report');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadPdf = async (report: InsuranceReport) => {
    try {
      const blob = await insuranceApi.downloadReportPdf(report.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `insurance-report-${report.id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setSnackbar('Failed to download PDF');
    }
  };

  const handleSubmitClaim = async (report: InsuranceReport) => {
    try {
      const updated = await insuranceApi.submitClaim(report.id);
      setReports((prev) => prev.map((r) => (r.id === report.id ? updated : r)));
      if (selectedReport?.id === report.id) setSelectedReport(updated);
      setSnackbar('Claim submitted successfully');
    } catch {
      setSnackbar('Failed to submit claim');
    }
  };

  if (loading) {
    return (
      <Box>
        <Skeleton variant="text" width={200} height={40} sx={{ mb: 2 }} />
        <Grid container spacing={3}>
          {[1, 2, 3].map((i) => (
            <Grid item xs={12} md={4} key={i}>
              <Skeleton variant="rounded" height={200} sx={{ borderRadius: 2 }} />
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
          <Typography variant="h4" fontWeight={700}>Insurance</Typography>
          <Typography variant="body2" color="text.secondary">
            Generate and manage insurance reports
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setGenerateDialog(true)}
          disabled={crashEvents.length === 0}
        >
          Generate Report
        </Button>
      </Box>

      {/* Stats */}
      <Grid container spacing={2} mb={3}>
        {[
          { label: 'Total Reports', value: reports.length, color: '#1e88e5' },
          { label: 'Submitted', value: reports.filter((r) => r.claimStatus === 'submitted').length, color: '#ff9800' },
          { label: 'Processed', value: reports.filter((r) => r.claimStatus === 'processed').length, color: '#4caf50' },
        ].map((stat, i) => (
          <Grid item xs={4} key={stat.label}>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
              <Card>
                <CardContent sx={{ p: 2, '&:last-child': { pb: 2 }, textAlign: 'center' }}>
                  <Typography variant="h4" fontWeight={700} sx={{ color: stat.color }}>
                    {stat.value}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">{stat.label}</Typography>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>
        ))}
      </Grid>

      {/* Reports List */}
      {reports.length === 0 ? (
        <Card>
          <CardContent>
            <Box textAlign="center" py={6}>
              <Assessment sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h5" fontWeight={600}>No Reports Yet</Typography>
              <Typography variant="body2" color="text.secondary" mt={1}>
                Generate an insurance report from a crash event
              </Typography>
            </Box>
          </CardContent>
        </Card>
      ) : (
        <TableContainer component={Card}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Report ID</TableCell>
                <TableCell>Generated</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Claim ID</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {reports.map((report) => {
                const config = statusConfig[report.claimStatus || report.status || 'draft'] || statusConfig.draft;
                return (
                  <TableRow key={report.id} hover sx={{ cursor: 'pointer' }} onClick={() => setSelectedReport(report)}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>
                        {report.id.substring(0, 8)}...
                      </Typography>
                    </TableCell>
                    <TableCell>{report.createdAt && !isNaN(new Date(report.createdAt).getTime()) ? format(new Date(report.createdAt), 'MMM dd, yyyy HH:mm') : 'N/A'}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        icon={config.icon}
                        label={config.label}
                        sx={{ bgcolor: `${config.color}15`, color: config.color }}
                      />
                    </TableCell>
                    <TableCell>{report.claimStatus || '—'}</TableCell>
                    <TableCell align="right">
                      <Button
                        size="small"
                        onClick={(e) => { e.stopPropagation(); setSelectedReport(report); }}
                      >
                        <Visibility sx={{ fontSize: 18 }} />
                      </Button>
                      {(report.claimStatus || report.status) === 'generated' && (
                        <Button
                          size="small"
                          onClick={(e) => { e.stopPropagation(); handleDownloadPdf(report); }}
                        >
                          <Download sx={{ fontSize: 18 }} />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Report Detail Dialog */}
      <Dialog
        open={!!selectedReport}
        onClose={() => setSelectedReport(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { bgcolor: '#111d2e', backgroundImage: 'none' } }}
      >
        {selectedReport && (
          <>
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h6" fontWeight={600}>Insurance Report</Typography>
              <Chip
                size="small"
                icon={statusConfig[selectedReport.claimStatus || selectedReport.status || 'draft']?.icon}
                label={statusConfig[selectedReport.claimStatus || selectedReport.status || 'draft']?.label}
                sx={{ bgcolor: `${statusConfig[selectedReport.claimStatus || selectedReport.status || 'draft']?.color}15`, color: statusConfig[selectedReport.claimStatus || selectedReport.status || 'draft']?.color }}
              />
            </DialogTitle>
            <DialogContent>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>Report Data</Typography>
                  <Paper sx={{ p: 2, bgcolor: '#0a1628', border: '1px solid #1e3048' }}>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                      {typeof selectedReport.reportData === 'string' ? selectedReport.reportData : JSON.stringify(selectedReport.reportData, null, 2)}
                    </Typography>
                  </Paper>
                </Grid>
                {selectedReport.pdfUrl && (
                  <Grid item xs={12}>
                    <Button
                      variant="outlined"
                      startIcon={<Download />}
                      onClick={() => window.open(selectedReport.pdfUrl, '_blank')}
                    >
                      View PDF
                    </Button>
                  </Grid>
                )}
              </Grid>
            </DialogContent>
            <DialogActions sx={{ p: 2, gap: 1 }}>
              {(selectedReport.claimStatus || selectedReport.status) === 'generated' && (
                <>
                  <Button onClick={() => handleDownloadPdf(selectedReport)} startIcon={<Download />}>
                    Download PDF
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<Send />}
                    onClick={() => handleSubmitClaim(selectedReport)}
                  >
                    Submit Claim
                  </Button>
                </>
              )}
              <Button onClick={() => setSelectedReport(null)}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Generate Dialog */}
      <Dialog
        open={generateDialog}
        onClose={() => setGenerateDialog(false)}
        PaperProps={{ sx: { bgcolor: '#111d2e', backgroundImage: 'none' } }}
      >
        <DialogTitle>
          <Typography variant="h6" fontWeight={600}>Generate Insurance Report</Typography>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Select a crash event to generate an insurance report for
          </Typography>
          <TextField
            fullWidth
            select
            label="Crash Event"
            value={selectedCrashId}
            onChange={(e) => setSelectedCrashId(e.target.value)}
            SelectProps={{ native: true }}
          >
            <option value="">Select an event...</option>
            {crashEvents.map((event) => (
              <option key={event.id} value={event.id}>
                {event.timestamp && !isNaN(new Date(event.timestamp).getTime()) ? format(new Date(event.timestamp), 'MMM dd, yyyy') : 'N/A'} - {event.severity} ({(event.impactForce ?? 0).toFixed(1)}g)
              </option>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button onClick={() => setGenerateDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleGenerate}
            disabled={!selectedCrashId || generating}
          >
            {generating ? 'Generating...' : 'Generate Report'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={!!snackbar}
        autoHideDuration={4000}
        onClose={() => setSnackbar('')}
        message={snackbar}
      />
    </Box>
  );
};

export default Insurance;
