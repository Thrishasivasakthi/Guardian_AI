import React from 'react';
import { Link as RouterLink, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Box, Card, CardContent, Typography, TextField, Button, Link,
  Alert, InputAdornment, IconButton,
} from '@mui/material';
import { Visibility, VisibilityOff, Shield, Login as LoginIcon } from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

const schema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type FormData = z.infer<typeof schema>;

const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const from = (location.state as { from?: Location })?.from?.pathname || '/dashboard';

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setError('');
    setIsSubmitting(true);
    try {
      await login(data);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed. Please check your credentials.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Box
      minHeight="100vh"
      display="flex"
      alignItems="center"
      justifyContent="center"
      sx={{
        background: 'linear-gradient(135deg, #060918 0%, #0d1225 40%, #0a0e27 100%)',
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: '-20%',
          left: '-10%',
          width: '50%',
          height: '50%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0,180,216,0.08) 0%, transparent 70%)',
          filter: 'blur(60px)',
        },
        '&::after': {
          content: '""',
          position: 'absolute',
          bottom: '-20%',
          right: '-10%',
          width: '50%',
          height: '50%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(124,58,237,0.08) 0%, transparent 70%)',
          filter: 'blur(60px)',
        },
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
      >
        <Card sx={{
          width: 460,
          maxWidth: '90vw',
          background: 'linear-gradient(135deg, rgba(12,16,40,0.9) 0%, rgba(6,9,24,0.95) 100%)',
          border: '1px solid rgba(100,130,255,0.1)',
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '2px',
            background: 'linear-gradient(90deg, transparent, #00b4d8, #7c3aed, transparent)',
          },
        }}>
          <CardContent sx={{ p: 5 }}>
            <Box display="flex" alignItems="center" justifyContent="center" gap={2} mb={4}>
              <Box sx={{
                width: 52,
                height: 52,
                borderRadius: 3.5,
                background: 'linear-gradient(135deg, #00b4d8, #7c3aed)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 24px rgba(0,180,216,0.4)',
                position: 'relative',
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  inset: -3,
                  borderRadius: 5,
                  background: 'linear-gradient(135deg, #00b4d8, #7c3aed)',
                  opacity: 0.2,
                  filter: 'blur(10px)',
                  zIndex: -1,
                },
              }}>
                <Shield sx={{ fontSize: 28, color: '#fff' }} />
              </Box>
              <Box>
                <Typography variant="h5" fontWeight={800} sx={{
                  background: 'linear-gradient(135deg, #00d4ff, #7c3aed)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  letterSpacing: '0.08em',
                }}>
                  GUARDIAN AI
                </Typography>
                <Typography variant="caption" sx={{ color: '#5c6bc0', letterSpacing: '0.1em', fontSize: '0.65rem' }}>
                  ACCIDENT PREVENTION SYSTEM
                </Typography>
              </Box>
            </Box>

            <Typography variant="h5" fontWeight={700} textAlign="center" mb={1} sx={{ color: '#e8eaf6' }}>
              Welcome Back
            </Typography>
            <Typography variant="body2" textAlign="center" mb={4} sx={{ color: '#5c6bc0' }}>
              Sign in to access your safety dashboard
            </Typography>

            {error && (
              <Alert severity="error" sx={{
                mb: 3,
                borderRadius: 3,
                bgcolor: 'rgba(255,71,87,0.08)',
                border: '1px solid rgba(255,71,87,0.2)',
              }}>
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit(onSubmit)}>
              <TextField
                fullWidth
                label="Email"
                type="email"
                margin="normal"
                {...register('email')}
                error={!!errors.email}
                helperText={errors.email?.message}
                autoComplete="email"
                autoFocus
              />
              <TextField
                fullWidth
                label="Password"
                type={showPassword ? 'text' : 'password'}
                margin="normal"
                {...register('password')}
                error={!!errors.password}
                helperText={errors.password?.message}
                autoComplete="current-password"
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small" sx={{ color: '#5c6bc0' }}>
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              <Button
                fullWidth
                type="submit"
                variant="contained"
                size="large"
                disabled={isSubmitting}
                startIcon={isSubmitting ? undefined : <LoginIcon />}
                sx={{ mt: 4, py: 1.5, fontSize: '1rem', fontWeight: 700, borderRadius: 3 }}
              >
                {isSubmitting ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>

            <Typography variant="body2" textAlign="center" mt={3} sx={{ color: '#5c6bc0' }}>
              Don't have an account?{' '}
              <Link component={RouterLink} to="/register" sx={{
                background: 'linear-gradient(135deg, #00b4d8, #7c3aed)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                fontWeight: 600,
                '&:hover': {
                  filter: 'brightness(1.2)',
                },
              }}>
                Create Account
              </Link>
            </Typography>
          </CardContent>
        </Card>
      </motion.div>
    </Box>
  );
};

export default Login;
