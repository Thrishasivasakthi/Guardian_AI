import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, TextInput, Button, Checkbox, HelperText } from 'react-native-paper';
import Icon from 'react-native-vector-icons/Ionicons';
import { useAuth } from '../context/AuthContext';
import { colors, typography, spacing, borderRadius } from '../theme';

export default function LoginScreen({ navigation }: any) {
  const { login, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  const handleLogin = async () => {
    setError('');

    if (!email.trim()) {
      setError('Email is required');
      return;
    }
    if (!password.trim()) {
      setError('Password is required');
      return;
    }

    try {
      await login({ email: email.trim(), password });
    } catch (err: any) {
      setError(err.message || 'Login failed. Please try again.');
    }
  };

  const handleBiometricLogin = async () => {
    try {
      await login({ email: email.trim(), password, biometricToken: 'biometric' });
    } catch (err: any) {
      setError(err.message || 'Biometric login failed.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Icon name="shield-checkmark" size={64} color={colors.primary} />
          </View>
          <Text style={styles.title}>Guardian AI</Text>
          <Text style={styles.subtitle}>AI-Powered Safety Platform</Text>
        </View>

        <View style={styles.form}>
          <TextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            mode="outlined"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            left={<TextInput.Icon icon="email" color={colors.textMuted} />}
            outlineColor={colors.border}
            activeOutlineColor={colors.primary}
            style={styles.input}
            textColor={colors.text}
            theme={{
              colors: {
                background: colors.surface,
                placeholder: colors.textMuted,
              },
            }}
          />

          <TextInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            mode="outlined"
            secureTextEntry={!showPassword}
            left={<TextInput.Icon icon="lock" color={colors.textMuted} />}
            right={
              <TextInput.Icon
                icon={showPassword ? 'eye-off' : 'eye'}
                color={colors.textMuted}
                onPress={() => setShowPassword(!showPassword)}
              />
            }
            outlineColor={colors.border}
            activeOutlineColor={colors.primary}
            style={styles.input}
            textColor={colors.text}
            theme={{
              colors: {
                background: colors.surface,
                placeholder: colors.textMuted,
              },
            }}
          />

          <View style={styles.options}>
            <Checkbox.Item
              label="Remember me"
              status={rememberMe ? 'checked' : 'unchecked'}
              onPress={() => setRememberMe(!rememberMe)}
              color={colors.primary}
              uncheckedColor={colors.textMuted}
              labelStyle={styles.checkboxLabel}
              position="leading"
            />
            <Button
              mode="text"
              onPress={() => {}}
              labelStyle={styles.forgotPassword}
              compact
            >
              Forgot Password?
            </Button>
          </View>

          {error ? (
            <HelperText type="error" visible style={styles.error}>
              {error}
            </HelperText>
          ) : null}

          <Button
            mode="contained"
            onPress={handleLogin}
            loading={isLoading}
            disabled={isLoading}
            buttonColor={colors.primary}
            style={styles.loginButton}
            labelStyle={styles.loginButtonLabel}
            contentStyle={styles.loginButtonContent}
          >
            Sign In
          </Button>

          {biometricAvailable && (
            <Button
              mode="outlined"
              onPress={handleBiometricLogin}
              icon="fingerprint"
              style={styles.biometricButton}
              labelStyle={styles.biometricButtonLabel}
              textColor={colors.primary}
            >
              Sign in with Biometrics
            </Button>
          )}

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          <Button
            mode="text"
            onPress={() => navigation.navigate('Register')}
            labelStyle={styles.registerLink}
          >
            Don't have an account?{' '}
            <Text style={styles.registerHighlight}>Sign Up</Text>
          </Button>
        </View>

        <View style={styles.footer}>
          <Icon name="shield-checkmark" size={14} color={colors.textMuted} />
          <Text style={styles.footerText}>
            Protected by enterprise-grade encryption
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxxl,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xxxl,
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h1,
    fontSize: 32,
    color: colors.primary,
  },
  subtitle: {
    ...typography.body,
    marginTop: spacing.xs,
  },
  form: {
    gap: spacing.md,
  },
  input: {
    backgroundColor: colors.surface,
  },
  options: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  checkboxLabel: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 13,
  },
  forgotPassword: {
    ...typography.body,
    color: colors.primary,
    fontSize: 13,
  },
  error: {
    textAlign: 'center',
    color: colors.danger,
  },
  loginButton: {
    borderRadius: borderRadius.md,
    marginTop: spacing.sm,
  },
  loginButtonLabel: {
    ...typography.button,
    fontSize: 16,
  },
  loginButtonContent: {
    height: 52,
  },
  biometricButton: {
    borderRadius: borderRadius.md,
    borderColor: colors.border,
    borderWidth: 1,
  },
  biometricButtonLabel: {
    ...typography.button,
    color: colors.primary,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    ...typography.caption,
    marginHorizontal: spacing.md,
  },
  registerLink: {
    ...typography.body,
    color: colors.textSecondary,
  },
  registerHighlight: {
    color: colors.primary,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xxxl,
    gap: spacing.xs,
  },
  footerText: {
    ...typography.caption,
    fontSize: 11,
  },
});
