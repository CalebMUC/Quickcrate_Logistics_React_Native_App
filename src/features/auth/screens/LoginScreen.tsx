/**
 * LoginScreen — Phase 2 Full Implementation
 * Phone number + password login with role-based navigation.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '@navigation/types';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { authService } from '@api/authService';
import { useAuthStore } from '@store/authStore';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const { setAuth, isLoading, setLoading } = useAuthStore();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string; password?: string }>({});

  const validate = () => {
    const e: typeof errors = {};
    if (!phoneNumber.trim()) e.phone = 'Phone number is required';
    else if (!/^\+?[0-9]{9,15}$/.test(phoneNumber.replace(/\s/g, '')))
      e.phone = 'Enter a valid phone number';
    if (!password) e.password = 'Password is required';
    else if (password.length < 6) e.password = 'Password must be at least 6 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const { data } = await authService.login({
        phoneNumber: phoneNumber.replace(/\s/g, ''),
        password,
      });
      await setAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user,
      });
    } catch (err: any) {
      const isTimeout = err?.code === 'ECONNABORTED' || err?.message?.includes('timeout');
      const serverMsg = err?.response?.data?.message;
      const debugInfo = `code=${err?.code} status=${err?.response?.status} msg=${err?.message}`;
      console.error('[LoginScreen] Login error:', JSON.stringify({ code: err?.code, status: err?.response?.status, data: err?.response?.data, message: err?.message }));
      const msg = isTimeout
        ? 'Server is taking too long. Please try again.'
        : serverMsg
          ? serverMsg
          : `Login failed. (${debugInfo})`;
      Alert.alert('Login Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Hero */}
          <View style={styles.hero}>
            <View style={styles.logoContainer}>
              <Text style={styles.logoMark}>Q</Text>
            </View>
            <Text style={styles.appName}>Quickcrate Express</Text>
            <Text style={styles.tagline}>Logistics Made Simple</Text>
          </View>

          {/* Form Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Welcome back</Text>
            <Text style={styles.cardSubtitle}>Sign in to your account</Text>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                style={[styles.input, errors.phone ? styles.inputError : null]}
                placeholder="+254 700 000 000"
                placeholderTextColor={Colors.textMuted}
                keyboardType="phone-pad"
                value={phoneNumber}
                onChangeText={v => { setPhoneNumber(v); if (errors.phone) setErrors(e => ({ ...e, phone: undefined })); }}
                autoCorrect={false}
              />
              {errors.phone ? <Text style={styles.errorText}>{errors.phone}</Text> : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  style={[styles.input, styles.passwordInput, errors.password ? styles.inputError : null]}
                  placeholder="Enter your password"
                  placeholderTextColor={Colors.textMuted}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={v => { setPassword(v); if (errors.password) setErrors(e => ({ ...e, password: undefined })); }}
                  autoCorrect={false}
                />
                <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword(p => !p)}>
                  <Text style={styles.eyeText}>{showPassword ? '🙈' : '👁️'}</Text>
                </TouchableOpacity>
              </View>
              {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
            </View>

            <TouchableOpacity style={styles.forgotBtn} onPress={() => navigation.navigate('ForgotPassword')}>
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.primaryBtn, isLoading && styles.primaryBtnDisabled]}
              onPress={handleLogin}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              {isLoading ? <ActivityIndicator color={Colors.white} /> : <Text style={styles.primaryBtnText}>Sign In</Text>}
            </TouchableOpacity>
          </View>

          {/* Register link */}
          <View style={styles.registerSection}>
            <Text style={styles.registerLabel}>Don't have an account?</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')} activeOpacity={0.8}>
              <Text style={styles.registerLink}>Register here</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footer}>Quickcrate Express © 2026</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};


const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  kav: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: Spacing.xl, paddingVertical: Spacing['2xl'] },
  hero: { alignItems: 'center', marginBottom: Spacing['2xl'] },
  logoContainer: {
    width: 80, height: 80, borderRadius: BorderRadius.xl,
    backgroundColor: Colors.primary, justifyContent: 'center',
    alignItems: 'center', marginBottom: Spacing.md, ...Shadows.button,
  },
  logoMark: { fontSize: 36, fontWeight: '800', color: Colors.white, letterSpacing: -1 },
  appName: { ...Typography.h1, color: Colors.textPrimary, marginBottom: 4 },
  tagline: { ...Typography.bodyMedium, color: Colors.textSecondary },
  card: {
    backgroundColor: Colors.surface, borderRadius: BorderRadius.lg,
    padding: Spacing.xl, ...Shadows.card, marginBottom: Spacing.xl,
  },
  cardTitle: { ...Typography.h2, color: Colors.textPrimary, marginBottom: 4 },
  cardSubtitle: { ...Typography.bodyMedium, color: Colors.textSecondary, marginBottom: Spacing.xl },
  fieldGroup: { marginBottom: Spacing.md },
  label: { ...Typography.labelMedium, color: Colors.textPrimary, marginBottom: Spacing.xs },
  input: {
    height: 50, borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: BorderRadius.md, paddingHorizontal: Spacing.md,
    ...Typography.bodyMedium, color: Colors.textPrimary, backgroundColor: Colors.white,
  },
  inputError: { borderColor: Colors.error },
  passwordRow: { flexDirection: 'row' as const, alignItems: 'center' as const },
  passwordInput: { flex: 1 },
  eyeBtn: { position: 'absolute' as const, right: 12, height: 50, justifyContent: 'center' as const },
  eyeText: { fontSize: 18 },
  errorText: { ...Typography.caption, color: Colors.error, marginTop: 4 },
  forgotBtn: { alignSelf: 'flex-end' as const, marginBottom: Spacing.lg },
  forgotText: { ...Typography.bodySmall, color: Colors.primary, fontWeight: '600' as const },
  primaryBtn: {
    height: 52, backgroundColor: Colors.primary, borderRadius: BorderRadius.md,
    justifyContent: 'center' as const, alignItems: 'center' as const, ...Shadows.button,
  },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryBtnText: { ...Typography.buttonLarge, color: Colors.white },
  registerSection: { alignItems: 'center' as const, marginBottom: Spacing.xl },
  registerLabel: { ...Typography.bodySmall, color: Colors.textSecondary, marginBottom: Spacing.sm },
  registerLink: { ...Typography.bodyMedium, color: Colors.primary, fontWeight: '700' as const },
  footer: { ...Typography.caption, color: Colors.textMuted, textAlign: 'center' as const, marginTop: Spacing.md },
});

