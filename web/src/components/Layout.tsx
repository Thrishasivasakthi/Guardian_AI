import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar, Toolbar, Typography, Drawer, List, ListItemButton, ListItemIcon,
  ListItemText, Box, IconButton, Badge, Avatar, Menu, MenuItem, Divider,
  useMediaQuery, useTheme, Chip,
} from '@mui/material';
import {
  Menu as MenuIcon, Dashboard, Speed, Warning, EmergencyShare,
  Assessment, CameraAlt, Analytics, Person, Settings, Notifications,
  Logout, Shield, FiberManualRecord, AutoAwesome,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useAlerts } from '../context/AlertContext';

const DRAWER_WIDTH = 260;

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: <Dashboard />, gradient: 'linear-gradient(135deg, #00b4d8, #0077b6)' },
  { label: 'Risk Monitor', path: '/risk-monitor', icon: <Speed />, gradient: 'linear-gradient(135deg, #ffab00, #ff6d00)' },
  { label: 'Crash History', path: '/crash-history', icon: <Warning />, gradient: 'linear-gradient(135deg, #ff4757, #c0392b)' },
  { label: 'Emergency', path: '/emergency', icon: <EmergencyShare />, gradient: 'linear-gradient(135deg, #ff4757, #e91e63)' },
  { label: 'Insurance', path: '/insurance', icon: <Assessment />, gradient: 'linear-gradient(135deg, #7c3aed, #5b21b6)' },
  { label: 'Witness Mode', path: '/witness', icon: <CameraAlt />, gradient: 'linear-gradient(135deg, #00e676, #00c853)' },
  { label: 'Analytics', path: '/analytics', icon: <Analytics />, gradient: 'linear-gradient(135deg, #00b4d8, #7c3aed)' },
];

const Layout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { unacknowledgedCount, isConnected } = useAlerts();

  const drawer = (
    <Box sx={{
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      background: 'linear-gradient(180deg, rgba(6,9,24,0.98) 0%, rgba(8,12,32,0.95) 50%, rgba(6,9,24,0.98) 100%)',
      position: 'relative',
      overflow: 'hidden',
      '&::before': {
        content: '""',
        position: 'absolute',
        top: 0,
        right: 0,
        width: '1px',
        height: '100%',
        background: 'linear-gradient(180deg, transparent, rgba(0,180,216,0.2), rgba(124,58,237,0.2), transparent)',
      },
    }}>
      {/* Brand */}
      <Box sx={{
        p: 2.5,
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        position: 'relative',
      }}>
        <Box sx={{
          width: 44,
          height: 44,
          borderRadius: 3,
          background: 'linear-gradient(135deg, #00b4d8, #7c3aed)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 20px rgba(0,180,216,0.4)',
          position: 'relative',
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: -2,
            borderRadius: 4,
            background: 'linear-gradient(135deg, #00b4d8, #7c3aed)',
            opacity: 0.3,
            filter: 'blur(8px)',
            zIndex: -1,
          },
        }}>
          <Shield sx={{ fontSize: 24, color: '#fff' }} />
        </Box>
        <Box>
          <Typography variant="h6" fontWeight={800} sx={{
            background: 'linear-gradient(135deg, #00d4ff, #7c3aed)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '0.08em',
            fontSize: '1rem',
          }}>
            GUARDIAN
          </Typography>
          <Typography variant="caption" sx={{ color: '#5c6bc0', fontSize: '0.65rem', letterSpacing: '0.1em' }}>
            AI PROTECTION
          </Typography>
        </Box>
      </Box>

      <Divider sx={{ mx: 2, opacity: 0.08 }} />

      {/* Nav Items */}
      <List sx={{ flex: 1, px: 1.5, py: 1.5 }}>
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <motion.div
              key={item.path}
              whileHover={{ x: 4 }}
              transition={{ duration: 0.15 }}
            >
              <ListItemButton
                onClick={() => {
                  navigate(item.path);
                  if (isMobile) setMobileOpen(false);
                }}
                sx={{
                  borderRadius: 3,
                  mb: 0.5,
                  px: 1.5,
                  py: 1,
                  position: 'relative',
                  overflow: 'hidden',
                  backgroundColor: isActive ? 'rgba(0,180,216,0.08)' : 'transparent',
                  '&::before': isActive ? {
                    content: '""',
                    position: 'absolute',
                    left: 0,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: 3,
                    height: '60%',
                    borderRadius: '0 4px 4px 0',
                    background: item.gradient,
                    boxShadow: `0 0 12px ${item.gradient.includes('#00b4d8') ? 'rgba(0,180,216,0.6)' : item.gradient.includes('#ff4757') ? 'rgba(255,71,87,0.6)' : 'rgba(124,58,237,0.6)'}`,
                  } : {},
                  '&:hover': {
                    backgroundColor: isActive ? 'rgba(0,180,216,0.12)' : 'rgba(100,130,255,0.04)',
                  },
                }}
              >
                <ListItemIcon sx={{
                  color: isActive ? '#00d4ff' : '#5c6bc0',
                  minWidth: 42,
                  transition: 'color 0.2s',
                  ...(isActive && {
                    filter: 'drop-shadow(0 0 8px rgba(0,180,216,0.5))',
                  }),
                }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: '0.875rem',
                    fontWeight: isActive ? 600 : 400,
                    color: isActive ? '#e8eaf6' : '#7986cb',
                    transition: 'color 0.2s',
                  }}
                />
                {item.path === '/emergency' && (
                  <Chip
                    size="small"
                    label="SOS"
                    sx={{
                      height: 22,
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      background: 'linear-gradient(135deg, #ff4757, #e91e63)',
                      color: '#fff',
                      boxShadow: '0 2px 12px rgba(255,71,87,0.4)',
                      animation: 'pulse 2s infinite',
                      '@keyframes pulse': {
                        '0%, 100%': { boxShadow: '0 2px 12px rgba(255,71,87,0.4)' },
                        '50%': { boxShadow: '0 2px 24px rgba(255,71,87,0.7)' },
                      },
                    }}
                  />
                )}
              </ListItemButton>
            </motion.div>
          );
        })}
      </List>

      <Divider sx={{ mx: 2, opacity: 0.08 }} />

      {/* Bottom */}
      <Box sx={{ p: 1.5 }}>
        <ListItemButton
          onClick={() => { navigate('/settings'); if (isMobile) setMobileOpen(false); }}
          sx={{
            borderRadius: 3,
            py: 1,
            '&:hover': { backgroundColor: 'rgba(100,130,255,0.04)' },
          }}
        >
          <ListItemIcon sx={{ color: '#5c6bc0', minWidth: 42 }}><Settings /></ListItemIcon>
          <ListItemText primary="Settings" primaryTypographyProps={{ fontSize: '0.875rem', color: '#7986cb' }} />
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="fixed" elevation={0} sx={{ zIndex: theme.zIndex.drawer + 1 }}>
        <Toolbar>
          <IconButton color="inherit" edge="start" onClick={() => setMobileOpen(!mobileOpen)} sx={{ mr: 2, display: { md: 'none' } }}>
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap sx={{
            flexGrow: 1,
            fontWeight: 700,
            letterSpacing: '0.02em',
          }}>
            {navItems.find((n) => n.path === location.pathname)?.label || 'GUARDIAN AI'}
          </Typography>
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            mr: 2,
            px: 1.5,
            py: 0.5,
            borderRadius: 2,
            border: '1px solid rgba(100,130,255,0.08)',
          }}>
            <Box sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              bgcolor: isConnected ? '#00e676' : '#ff4757',
              boxShadow: `0 0 12px ${isConnected ? 'rgba(0,230,118,0.6)' : 'rgba(255,71,87,0.6)'}`,
              animation: isConnected ? 'glow 2s infinite' : 'none',
              '@keyframes glow': {
                '0%, 100%': { boxShadow: `0 0 8px ${isConnected ? 'rgba(0,230,118,0.4)' : 'rgba(255,71,87,0.4)'}` },
                '50%': { boxShadow: `0 0 16px ${isConnected ? 'rgba(0,230,118,0.8)' : 'rgba(255,71,87,0.8)'}` },
              },
            }} />
            <Typography variant="caption" sx={{ color: isConnected ? '#00e676' : '#ff4757', fontWeight: 600, fontSize: '0.7rem' }}>
              {isConnected ? 'LIVE' : 'OFFLINE'}
            </Typography>
          </Box>
          <IconButton color="inherit" onClick={() => navigate('/dashboard')} sx={{ mr: 1 }}>
            <Badge badgeContent={unacknowledgedCount} sx={{ '& .MuiBadge-badge': { background: 'linear-gradient(135deg, #ff4757, #e91e63)' } }}>
              <Notifications sx={{ color: '#7986cb' }} />
            </Badge>
          </IconButton>
          <IconButton onClick={(e) => setAnchorEl(e.currentTarget)}>
            <Avatar
              sx={{
                width: 38,
                height: 38,
                background: 'linear-gradient(135deg, #00b4d8, #7c3aed)',
                fontSize: '0.85rem',
                fontWeight: 700,
                boxShadow: '0 2px 12px rgba(0,180,216,0.3)',
              }}
            >
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </Avatar>
          </IconButton>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={() => setAnchorEl(null)}
            PaperProps={{
              sx: {
                mt: 1,
                borderRadius: 3,
                border: '1px solid rgba(100,130,255,0.1)',
                background: 'rgba(12,16,40,0.95)',
                backdropFilter: 'blur(20px)',
              },
            }}
          >
            <MenuItem disabled>
              <Typography variant="body2" color="text.secondary">
                {user?.email}
              </Typography>
            </MenuItem>
            <Divider sx={{ opacity: 0.08 }} />
            <MenuItem onClick={() => { navigate('/profile'); setAnchorEl(null); }} sx={{ borderRadius: 2, mx: 0.5 }}>
              <ListItemIcon><Person fontSize="small" sx={{ color: '#7986cb' }} /></ListItemIcon> Profile
            </MenuItem>
            <MenuItem onClick={() => { navigate('/settings'); setAnchorEl(null); }} sx={{ borderRadius: 2, mx: 0.5 }}>
              <ListItemIcon><Settings fontSize="small" sx={{ color: '#7986cb' }} /></ListItemIcon> Settings
            </MenuItem>
            <Divider sx={{ opacity: 0.08 }} />
            <MenuItem onClick={() => { logout(); setAnchorEl(null); }} sx={{ color: '#ff4757', borderRadius: 2, mx: 0.5 }}>
              <ListItemIcon><Logout fontSize="small" sx={{ color: '#ff4757' }} /></ListItemIcon> Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant={isMobile ? 'temporary' : 'permanent'}
          open={isMobile ? mobileOpen : true}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            '& .MuiDrawer-paper': {
              width: DRAWER_WIDTH,
              bgcolor: 'transparent',
              boxSizing: 'border-box',
              border: 'none',
            },
          }}
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, md: 3 },
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          mt: '64px',
          minHeight: 'calc(100vh - 64px)',
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </Box>
    </Box>
  );
};

export default Layout;
