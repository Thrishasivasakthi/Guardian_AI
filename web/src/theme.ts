import { createTheme, alpha } from '@mui/material/styles';

const premiumGradient = 'linear-gradient(135deg, #0a0e27 0%, #1a1f3a 50%, #0d1225 100%)';
const cardGradient = 'linear-gradient(135deg, rgba(15,20,50,0.9) 0%, rgba(10,15,35,0.95) 100%)';
const accentGradient = 'linear-gradient(135deg, #00d4ff 0%, #0091ff 50%, #7c3aed 100%)';
const dangerGradient = 'linear-gradient(135deg, #ff4757 0%, #ff6b81 100%)';
const successGradient = 'linear-gradient(135deg, #00e676 0%, #00c853 100%)';
const warningGradient = 'linear-gradient(135deg, #ffab00 0%, #ff6d00 100%)';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#00b4d8',
      light: '#48cae4',
      dark: '#0077b6',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#7c3aed',
      light: '#a78bfa',
      dark: '#5b21b6',
      contrastText: '#ffffff',
    },
    error: {
      main: '#ff4757',
      light: '#ff6b81',
      dark: '#c0392b',
    },
    warning: {
      main: '#ffab00',
      light: '#ffd54f',
      dark: '#ff6d00',
    },
    success: {
      main: '#00e676',
      light: '#69f0ae',
      dark: '#00c853',
    },
    background: {
      default: '#060918',
      paper: 'rgba(12,16,40,0.85)',
    },
    text: {
      primary: '#e8eaf6',
      secondary: '#7986cb',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: { fontWeight: 800, letterSpacing: '-0.03em' },
    h2: { fontWeight: 700, letterSpacing: '-0.02em' },
    h3: { fontWeight: 700, letterSpacing: '-0.01em' },
    h4: { fontWeight: 700 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.02em' },
  },
  shape: { borderRadius: 16 },
  shadows: [
    'none',
    '0 2px 8px rgba(0,0,0,0.3)',
    '0 4px 16px rgba(0,0,0,0.4)',
    '0 8px 32px rgba(0,0,0,0.5)',
    '0 12px 48px rgba(0,0,0,0.6)',
    ...Array(21).fill('0 16px 64px rgba(0,0,0,0.7)'),
  ] as any,
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          background: premiumGradient,
          minHeight: '100vh',
        },
        '::-webkit-scrollbar': { width: 6 },
        '::-webkit-scrollbar-track': { background: 'rgba(10,14,39,0.5)' },
        '::-webkit-scrollbar-thumb': {
          background: 'linear-gradient(180deg, #00b4d8, #7c3aed)',
          borderRadius: 3,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: cardGradient,
          backgroundColor: 'transparent',
          border: '1px solid rgba(100,130,255,0.08)',
          borderRadius: 20,
          backdropFilter: 'blur(20px)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.03)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          position: 'relative' as const,
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '1px',
            background: 'linear-gradient(90deg, transparent, rgba(0,180,216,0.3), rgba(124,58,237,0.3), transparent)',
          },
          '&:hover': {
            borderColor: 'rgba(0,180,216,0.2)',
            boxShadow: '0 12px 48px rgba(0,180,216,0.1), inset 0 1px 0 rgba(255,255,255,0.05)',
            transform: 'translateY(-2px)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          padding: '10px 24px',
          fontWeight: 600,
          fontSize: '0.9rem',
          letterSpacing: '0.02em',
        },
        contained: {
          background: accentGradient,
          boxShadow: '0 4px 20px rgba(0,180,216,0.3)',
          '&:hover': {
            background: 'linear-gradient(135deg, #00c6e8 0%, #0080e0 50%, #6c2ddb 100%)',
            boxShadow: '0 8px 32px rgba(0,180,216,0.5)',
            transform: 'translateY(-1px)',
          },
          '&:active': { transform: 'translateY(0)' },
        },
        outlined: {
          borderWidth: 2,
          borderColor: 'rgba(0,180,216,0.3)',
          '&:hover': {
            borderColor: '#00b4d8',
            background: 'rgba(0,180,216,0.08)',
            boxShadow: '0 0 20px rgba(0,180,216,0.15)',
          },
        },
        error: {
          background: dangerGradient,
          boxShadow: '0 4px 20px rgba(255,71,87,0.3)',
          '&:hover': {
            boxShadow: '0 8px 32px rgba(255,71,87,0.5)',
          },
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 12,
            backgroundColor: 'rgba(6,9,24,0.6)',
            backdropFilter: 'blur(10px)',
            '& fieldset': { borderColor: 'rgba(100,130,255,0.1)' },
            '&:hover fieldset': { borderColor: 'rgba(0,180,216,0.3)' },
            '&.Mui-focused fieldset': {
              borderColor: '#00b4d8',
              boxShadow: '0 0 20px rgba(0,180,216,0.15)',
            },
          },
          '& .MuiInputLabel-root': {
            color: '#7986cb',
            '&.Mui-focused': { color: '#00b4d8' },
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          fontWeight: 600,
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255,255,255,0.05)',
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          background: 'rgba(6,9,24,0.8)',
          backgroundImage: 'none',
          borderBottom: '1px solid rgba(100,130,255,0.08)',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRight: '1px solid rgba(100,130,255,0.06)',
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          backgroundColor: 'rgba(100,130,255,0.06)',
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundImage: cardGradient,
          border: '1px solid rgba(100,130,255,0.1)',
          backdropFilter: 'blur(30px)',
          borderRadius: 24,
        },
      },
    },
    MuiSwitch: {
      styleOverrides: {
        root: {
          '& .MuiSwitch-switchBase.Mui-checked': {
            color: '#00e676',
            '& + .MuiSwitch-track': { backgroundColor: '#00e676' },
          },
        },
      },
    },
    MuiSlider: {
      styleOverrides: {
        root: {
          '& .MuiSlider-thumb': {
            boxShadow: '0 0 12px rgba(0,180,216,0.5)',
          },
        },
      },
    },
  },
});

export { accentGradient, dangerGradient, successGradient, warningGradient, premiumGradient, cardGradient };
