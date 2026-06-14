import React, { useState } from 'react';
import {
  Grid, Card, CardContent, Typography, Box, TextField, Button,
  Avatar, Divider, Alert, Snackbar,
} from '@mui/material';
import { Person, Save, Lock } from '@mui/icons-material';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';

const profileSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  phoneNumber: z.string().min(10, 'Valid phone number required'),
  licenseNumber: z.string().optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type ProfileFormData = z.infer<typeof profileSchema>;
type PasswordFormData = z.infer<typeof passwordSchema>;

const Profile: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [snackbar, setSnackbar] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const { register: regProfile, handleSubmit: handleSubmitProfile, formState: { errors: profileErrors } } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      phoneNumber: user?.phoneNumber || '',
      licenseNumber: user?.licenseNumber || '',
    },
  });

  const { register: regPassword, handleSubmit: handleSubmitPassword, formState: { errors: passwordErrors }, reset: resetPassword } = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
  });

  const onSaveProfile = async (data: ProfileFormData) => {
    setProfileError('');
    setIsSavingProfile(true);
    try {
      await authApi.updateProfile(data);
      await refreshUser();
      setSnackbar('Profile updated successfully');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const onChangePassword = async (data: PasswordFormData) => {
    setPasswordError('');
    setIsChangingPassword(true);
    try {
      await authApi.changePassword(data.currentPassword, data.newPassword);
      resetPassword();
      setSnackbar('Password changed successfully');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Failed to change password');
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} mb={3}>Profile</Typography>

      <Grid container spacing={3}>
        {/* Profile Info */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2} mb={3}>
                <Avatar sx={{ width: 72, height: 72, bgcolor: 'primary.main', fontSize: '1.5rem' }}>
                  {user?.firstName?.[0]}{user?.lastName?.[0]}
                </Avatar>
                <Box>
                  <Typography variant="h5" fontWeight={600}>
                    {user?.firstName} {user?.lastName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">{user?.email}</Typography>
                </Box>
              </Box>

              <Divider sx={{ mb: 3 }} />

              {profileError && <Alert severity="error" sx={{ mb: 2 }}>{profileError}</Alert>}

              <form onSubmit={handleSubmitProfile(onSaveProfile)}>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="First Name" {...regProfile('firstName')}
                      error={!!profileErrors.firstName} helperText={profileErrors.firstName?.message} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="Last Name" {...regProfile('lastName')}
                      error={!!profileErrors.lastName} helperText={profileErrors.lastName?.message} />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField fullWidth label="Email" value={user?.email || ''} disabled />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="Phone Number" {...regProfile('phoneNumber')}
                      error={!!profileErrors.phoneNumber} helperText={profileErrors.phoneNumber?.message} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="License Number" {...regProfile('licenseNumber')} />
                  </Grid>
                </Grid>
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<Save />}
                  disabled={isSavingProfile}
                  sx={{ mt: 3 }}
                >
                  {isSavingProfile ? 'Saving...' : 'Save Profile'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </Grid>

        {/* Password Change */}
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                <Lock sx={{ mr: 0.5, verticalAlign: 'middle' }} /> Change Password
              </Typography>
              <Divider sx={{ mb: 2 }} />

              {passwordError && <Alert severity="error" sx={{ mb: 2 }}>{passwordError}</Alert>}

              <form onSubmit={handleSubmitPassword(onChangePassword)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <TextField fullWidth label="Current Password" type="password" {...regPassword('currentPassword')}
                  error={!!passwordErrors.currentPassword} helperText={passwordErrors.currentPassword?.message} />
                <TextField fullWidth label="New Password" type="password" {...regPassword('newPassword')}
                  error={!!passwordErrors.newPassword} helperText={passwordErrors.newPassword?.message} />
                <TextField fullWidth label="Confirm New Password" type="password" {...regPassword('confirmPassword')}
                  error={!!passwordErrors.confirmPassword} helperText={passwordErrors.confirmPassword?.message} />
                <Button type="submit" variant="contained" disabled={isChangingPassword}>
                  {isChangingPassword ? 'Changing...' : 'Change Password'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Snackbar open={!!snackbar} autoHideDuration={4000} onClose={() => setSnackbar('')} message={snackbar} />
    </Box>
  );
};

export default Profile;
