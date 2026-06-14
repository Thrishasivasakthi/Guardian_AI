import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, TextInput, Button, HelperText } from 'react-native-paper';
import Icon from 'react-native-vector-icons/Ionicons';
import { useAuth } from '../context/AuthContext';
import { colors, typography, spacing, borderRadius } from '../theme';

export default function RegisterScreen({ navigation }: any) {
  const { register, isLoading } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!firstName.trim()) newErrors.firstName = 'First name is required';
    if (!lastName.trim()) newErrors.lastName = 'Last name is required';

    if (!email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Invalid email address';
    }

    if (!phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (phone.replace(/\D/g, '').length < 10) {
      newErrors.phone = 'Invalid phone number';
    }

    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      newErrors.password = 'Password must contain uppercase, lowercase, and number';
    }

    if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;

    try {
      await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
    } catch (err: any) {
      setErrors({ general: err.message || 'Registration failed. Please try again.' });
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
          <Button
            mode="text"
            onPress={() => navigation.goBack()}
            icon="arrow-left"
            style={styles.backButton}
            labelStyle={styles.backButtonLabel}
            textColor={colors.textSecondary}
          >
            Back
          </Button>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join Guardian AI for safer driving</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.nameRow}>
            <TextInput
              label="First Name"
              value={firstName}
              onChangeText={(t) => { setFirstName(t); setErrors((p) => ({ ...p, firstName: '' })); }}
              mode="outlined"
              outlineColor={errors.firstName ? colors.danger : colors.border}
              activeOutlineColor={colors.primary}
              style={[styles.input, styles.halfInput]}
              textColor={colors.text}
              error={!!errors.firstName}
              theme={{ colors: { background: colors.surface, placeholder: colors.textMuted } }}
            />
            <TextInput
              label="Last Name"
              value={lastName}
              onChangeText={(t) => { setLastName(t); setErrors((p) => ({ ...p, lastName: '' })); }}
              mode="outlined"
              outlineColor={errors.lastName ? colors.danger : colors.border}
              activeOutlineColor={colors.primary}
              style={[styles.input, styles.halfInput]}
              textColor={colors.text}
              error={!!errors.lastName}
              theme={{ colors: { background: colors.surface, placeholder: colors.textMuted } }}
            />
          </View>
          {errors.firstName ? <HelperText type="error" visible>{errors.firstName}</HelperText> : null}

          <TextInput
            label="Email"
            value={email}
            onChangeText={(t) => { setEmail(t); setErrors((p) => ({ ...p, email: '' })); }}
            mode="outlined"
            keyboardType="email-address"
            autoCapitalize="none"
            left={<TextInput.Icon icon="email" color={colors.textMuted} />}
            outlineColor={errors.email ? colors.danger : colors.border}
            activeOutlineColor={colors.primary}
            style={styles.input}
            textColor={colors.text}
            error={!!errors.email}
            theme={{ colors: { background: colors.surface, placeholder: colors.textMuted } }}
          />
          {errors.email ? <HelperText type="error" visible>{errors.email}</HelperText> : null}

          <TextInput
            label="Phone Number"
            value={phone}
            onChangeText={(t) => { setPhone(t); setErrors((p) => ({ ...p, phone: '' })); }}
            mode="outlined"
            keyboardType="phone-pad"
            left={<TextInput.Icon icon="phone" color={colors.textMuted} />}
            outlineColor={errors.phone ? colors.danger : colors.border}
            activeOutlineColor={colors.primary}
            style={styles.input}
            textColor={colors.text}
            error={!!errors.phone}
            theme={{ colors: { background: colors.surface, placeholder: colors.textMuted } }}
          />
          {errors.phone ? <HelperText type="error" visible>{errors.phone}</HelperText> : null}

          <TextInput
            label="Password"
            value={password}
            onChangeText={(t) => { setPassword(t); setErrors((p) => ({ ...p, password: '' })); }}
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
            outlineColor={errors.password ? colors.danger : colors.border}
            activeOutlineColor={colors.primary}
            style={styles.input}
            textColor={colors.text}
            error={!!errors.password}
            theme={{ colors: { background: colors.surface, placeholder: colors.textMuted } }}
          />
          {errors.password ? <HelperText type="error" visible>{errors.password}</HelperText> : null}

          <TextInput
            label="Confirm Password"
            value={confirmPassword}
            onChangeText={(t) => { setConfirmPassword(t); setErrors((p) => ({ ...p, confirmPassword: '' })); }}
            mode="outlined"
            secureTextEntry={!showPassword}
            left={<TextInput.Icon icon="lock-check" color={colors.textMuted} />}
            outlineColor={errors.confirmPassword ? colors.danger : colors.border}
            activeOutlineColor={colors.primary}
            style={styles.input}
            textColor={colors.text}
            error={!!errors.confirmPassword}
            theme={{ colors: { background: colors.surface, placeholder: colors.textMuted } }}
          />
          {errors.confirmPassword ? <HelperText type="error" visible>{errors.confirmPassword}</HelperText> : null}

          {errors.general ? (
            <HelperText type="error" visible style={styles.generalError}>
              {errors.general}
            </HelperText>
          ) : null}

          <Button
            mode="contained"
            onPress={handleRegister}
            loading={isLoading}
            disabled={isLoading}
            buttonColor={colors.primary}
            style={styles.registerButton}
            labelStyle={styles.registerButtonLabel}
            contentStyle={styles.registerButtonContent}
          >
            Create Account
          </Button>

          <Button
            mode="text"
            onPress={() => navigation.goBack()}
            labelStyle={styles.loginLink}
          >
            Already have an account?{' '}
            <Text style={styles.loginHighlight}>Sign In</Text>
          </Button>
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
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxxl,
  },
  header: {
    marginBottom: spacing.xxl,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: spacing.lg,
  },
  backButtonLabel: {
    fontSize: 14,
  },
  title: {
    ...typography.h1,
    fontSize: 28,
  },
  subtitle: {
    ...typography.body,
    marginTop: spacing.xs,
  },
  form: {
    gap: spacing.sm,
  },
  nameRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  input: {
    backgroundColor: colors.surface,
  },
  halfInput: {
    flex: 1,
  },
  generalError: {
    textAlign: 'center',
    color: colors.danger,
  },
  registerButton: {
    borderRadius: borderRadius.md,
    marginTop: spacing.md,
  },
  registerButtonLabel: {
    ...typography.button,
    fontSize: 16,
  },
  registerButtonContent: {
    height: 52,
  },
  loginLink: {
    ...typography.body,
    color: colors.textSecondary,
  },
  loginHighlight: {
    color: colors.primary,
    fontWeight: '600',
  },
});
