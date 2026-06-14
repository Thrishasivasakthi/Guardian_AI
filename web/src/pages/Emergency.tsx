import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Grid, Card, CardContent, Typography, Box, Button, TextField,
  Dialog, DialogTitle, DialogContent, DialogActions, IconButton,
  List, ListItem, ListItemText, ListItemSecondaryAction, Chip,
  Alert, Skeleton, Divider, Paper,
} from '@mui/material';
import {
  EmergencyShare, Add, Delete, Edit, Phone, Cancel,
  LocationOn, CheckCircle, PersonAdd, Warning,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import Map from '../components/Map';
import { useEmergency } from '../hooks/useEmergency';
import { useSensorData } from '../hooks/useSensorData';
import type { EmergencyContact } from '../types';

const contactSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  relationship: z.string().min(1, 'Relationship is required'),
  phoneNumber: z.string().min(10, 'Valid phone number required'),
  email: z.string().email().optional().or(z.literal('')),
  isPrimary: z.boolean(),
});

type ContactFormData = z.infer<typeof contactSchema>;

const Emergency: React.FC = () => {
  const location = useLocation();
  const {
    activeEmergency, contacts, history, isLoading,
    triggerEmergency, cancelEmergency, loadContacts,
    addContact, updateContact, deleteContact, loadActiveEmergency, loadHistory,
  } = useEmergency();
  const { gps } = useSensorData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<EmergencyContact | null>(null);
  const [confirmDialog, setConfirmDialog] = useState(false);
  const [loading, setLoading] = useState(true);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: { isPrimary: false },
  });

  useEffect(() => {
    const load = async () => {
      await Promise.all([loadContacts(), loadActiveEmergency(), loadHistory()]);
      setLoading(false);
    };
    load();

    const state = location.state as { trigger?: boolean; lat?: number; lng?: number } | null;
    if (state?.trigger && gps) {
      triggerEmergency(gps.latitude, gps.longitude);
    }
  }, []);

  const onSubmitContact = async (data: ContactFormData) => {
    if (editingContact) {
      await updateContact(editingContact.id, data);
    } else {
      await addContact(data);
    }
    setDialogOpen(false);
    setEditingContact(null);
    reset();
  };

  const handleEditContact = (contact: EmergencyContact) => {
    setEditingContact(contact);
    reset(contact);
    setDialogOpen(true);
  };

  const handleTriggerEmergency = async () => {
    if (gps) {
      await triggerEmergency(gps.latitude, gps.longitude);
    } else {
      await triggerEmergency(0, 0);
    }
    setConfirmDialog(false);
  };

  if (loading) {
    return (
      <Box>
        <Skeleton variant="text" width={200} height={40} sx={{ mb: 2 }} />
        <Grid container spacing={3}>
          <Grid item xs={12}><Skeleton variant="rounded" height={200} sx={{ borderRadius: 2 }} /></Grid>
          <Grid item xs={12} md={6}><Skeleton variant="rounded" height={300} sx={{ borderRadius: 2 }} /></Grid>
        </Grid>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} mb={1}>Emergency</Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Emergency response management and contacts
      </Typography>

      <Grid container spacing={3}>
        {/* Active Emergency */}
        <Grid item xs={12}>
          {activeEmergency ? (
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <Card sx={{ border: '2px solid #f44336', bgcolor: 'rgba(244,67,54,0.05)' }}>
                <CardContent>
                  <Box display="flex" alignItems="center" justifyContent="space-between">
                    <Box display="flex" alignItems="center" gap={2}>
                      <Box
                        sx={{
                          width: 56, height: 56, borderRadius: '50%',
                          bgcolor: '#f44336', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          animation: 'pulse 1.5s infinite',
                        }}
                      >
                        <EmergencyShare sx={{ color: '#fff', fontSize: 32 }} />
                      </Box>
                      <Box>
                        <Typography variant="h5" fontWeight={700} color="error.main">
                          EMERGENCY ACTIVE
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Triggered {activeEmergency.triggeredAt && !isNaN(new Date(activeEmergency.triggeredAt).getTime()) ? format(new Date(activeEmergency.triggeredAt), 'PPpp') : 'N/A'}
                        </Typography>
                      </Box>
                    </Box>
                    <Button
                      variant="outlined"
                      color="success"
                      startIcon={<Cancel />}
                      onClick={() => cancelEmergency(activeEmergency.id)}
                      disabled={isLoading}
                    >
                      Cancel Emergency
                    </Button>
                  </Box>
                  {activeEmergency.aiSummary && (
                    <Paper sx={{ p: 2, mt: 2, bgcolor: '#0a1628', border: '1px solid #1e3048' }}>
                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                        AI Emergency Summary
                      </Typography>
                      <Typography variant="body2">{activeEmergency.aiSummary}</Typography>
                    </Paper>
                  )}
                  <Box mt={2}>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>Notified Contacts</Typography>
                    <Box display="flex" gap={1} flexWrap="wrap">
                      {(activeEmergency.contacts || []).map((c) => (
                        <Chip key={c.id} label={`${c.name} (${c.relationship})`} icon={<Phone sx={{ fontSize: 14 }} />} />
                      ))}
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" justifyContent="space-between">
                    <Box display="flex" alignItems="center" gap={2}>
                      <Box sx={{ width: 48, height: 48, borderRadius: 2, bgcolor: '#f4433615', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <EmergencyShare sx={{ color: '#f44336' }} />
                      </Box>
                      <Box>
                        <Typography variant="h6" fontWeight={600}>No Active Emergency</Typography>
                        <Typography variant="body2" color="text.secondary">
                          Press the button to trigger an emergency alert
                        </Typography>
                      </Box>
                    </Box>
                    <Button
                      variant="contained"
                      color="error"
                      size="large"
                      startIcon={<Warning />}
                      onClick={() => setConfirmDialog(true)}
                      sx={{ px: 4, py: 1.5, fontSize: '1rem', fontWeight: 700 }}
                    >
                      TRIGGER SOS
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </Grid>

        {/* Location Map */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                <LocationOn sx={{ mr: 0.5, verticalAlign: 'middle' }} />
                {activeEmergency ? 'Emergency Location' : 'Current Location'}
              </Typography>
              <Map
                center={
                  activeEmergency
                    ? [activeEmergency.latitude ?? 0, activeEmergency.longitude ?? 0]
                    : gps ? [gps.latitude, gps.longitude] : [37.7749, -122.4194]
                }
                zoom={15}
                height={300}
                showMyLocation={!activeEmergency}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Emergency Contacts */}
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6" fontWeight={600}>Contacts</Typography>
                <Button
                  size="small"
                  startIcon={<Add />}
                  onClick={() => { setEditingContact(null); reset(); setDialogOpen(true); }}
                >
                  Add
                </Button>
              </Box>
              {contacts.length === 0 ? (
                <Box textAlign="center" py={3}>
                  <PersonAdd sx={{ fontSize: 40, color: 'text.secondary', mb: 1 }} />
                  <Typography variant="body2" color="text.secondary">
                    No emergency contacts added yet
                  </Typography>
                </Box>
              ) : (
                <List dense>
                  {contacts.map((contact) => (
                    <ListItem key={contact.id} sx={{ px: 0 }}>
                      <ListItemText
                        primary={
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography variant="body2" fontWeight={500}>{contact.name}</Typography>
                            {contact.isPrimary && (
                              <Chip size="small" label="Primary" color="primary" sx={{ height: 18, fontSize: '0.6rem' }} />
                            )}
                          </Box>
                        }
                        secondary={
                          <Typography variant="caption" color="text.secondary">
                            {contact.relationship} • {contact.phoneNumber}
                          </Typography>
                        }
                      />
                      <ListItemSecondaryAction>
                        <IconButton size="small" onClick={() => handleEditContact(contact)}>
                          <Edit fontSize="small" />
                        </IconButton>
                        <IconButton size="small" onClick={() => deleteContact(contact.id)}>
                          <Delete fontSize="small" color="error" />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Emergency History */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>Emergency History</Typography>
              <Divider sx={{ mb: 2 }} />
              {history.length === 0 ? (
                <Box textAlign="center" py={3}>
                  <CheckCircle sx={{ fontSize: 40, color: 'success.main', mb: 1 }} />
                  <Typography variant="body2" color="text.secondary">No emergency history</Typography>
                </Box>
              ) : (
                <Box display="flex" flexDirection="column" gap={1.5}>
                  {history.map((item) => (
                    <Paper
                      key={item.id}
                      sx={{ p: 2, bgcolor: '#0a1628', border: '1px solid #1e3048', borderRadius: 2 }}
                    >
                      <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Box>
                          <Chip
                            size="small"
                            label={item.status}
                            color={item.status === 'completed' ? 'success' : item.status === 'cancelled' ? 'default' : 'error'}
                            sx={{ mb: 0.5 }}
                          />
                          <Typography variant="body2">
                            {item.triggeredAt && !isNaN(new Date(item.triggeredAt).getTime()) ? format(new Date(item.triggeredAt), 'MMM dd, yyyy HH:mm') : 'N/A'}
                          </Typography>
                        </Box>
                        <Typography variant="caption" color="text.secondary">
                          {(item.contacts || []).length} contacts notified
                        </Typography>
                      </Box>
                      {item.aiSummary && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                          {item.aiSummary.substring(0, 120)}...
                        </Typography>
                      )}
                    </Paper>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Add/Edit Contact Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditingContact(null); reset(); }}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { bgcolor: '#111d2e', backgroundImage: 'none' } }}
      >
        <DialogTitle>
          <Typography variant="h6" fontWeight={600}>
            {editingContact ? 'Edit Contact' : 'Add Emergency Contact'}
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Box component="form" id="contactForm" onSubmit={handleSubmit(onSubmitContact)} display="flex" flexDirection="column" gap={2} mt={1}>
            <TextField fullWidth label="Name" {...register('name')} error={!!errors.name} helperText={errors.name?.message} />
            <TextField fullWidth label="Relationship" {...register('relationship')} error={!!errors.relationship} helperText={errors.relationship?.message}
              placeholder="e.g., Spouse, Parent, Friend" />
            <TextField fullWidth label="Phone Number" {...register('phoneNumber')} error={!!errors.phoneNumber} helperText={errors.phoneNumber?.message} />
            <TextField fullWidth label="Email (optional)" {...register('email')} error={!!errors.email} helperText={errors.email?.message} />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => { setDialogOpen(false); setEditingContact(null); reset(); }}>Cancel</Button>
          <Button type="submit" form="contactForm" variant="contained" disabled={isLoading}>
            {editingContact ? 'Update' : 'Add Contact'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Confirm Trigger Dialog */}
      <Dialog
        open={confirmDialog}
        onClose={() => setConfirmDialog(false)}
        PaperProps={{ sx: { bgcolor: '#111d2e', backgroundImage: 'none' } }}
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={1}>
            <Warning sx={{ color: '#f44336' }} />
            <Typography variant="h6" fontWeight={600} color="error.main">Confirm Emergency</Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Typography>
            This will trigger an emergency alert and notify all your emergency contacts with your current location.
          </Typography>
          <Alert severity="warning" sx={{ mt: 2 }}>
            Only use this in case of a real emergency or accident.
          </Alert>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button onClick={() => setConfirmDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleTriggerEmergency}
            disabled={isLoading}
            sx={{ fontWeight: 700 }}
          >
            TRIGGER EMERGENCY
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Emergency;
