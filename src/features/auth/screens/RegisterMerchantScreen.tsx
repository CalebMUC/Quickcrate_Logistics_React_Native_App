/**
 * RegisterMerchantScreen — Phase 2
 * Business owner / merchant registration form.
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

type Props = NativeStackScreenProps<AuthStackParamList, 'RegisterMerchant'>;

export const RegisterMerchantScreen: React.FC<Props> = ({ navigation }) => {
  const { setAuth, isLoading, setLoading } = useAuthStore();
  const [form, setForm] = useState({
    fullName: '',
    phoneNumber: '',
    email: '',
    password: '',
    confirmPassword: '',
    businessName: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Partial<typeof form>>({});

  const set = (key: keyof typeof form) => (value: string) => {
    setForm(f => ({ ...f, [key]: value }));
    if (errors[key]) setErrors(e => ({ ...e, [key]: undefined }));
  };

  const validate = () => {
    const e: Partial<typeof form> = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required';
    if (!form.businessName.trim()) e.businessName = 'Business name is required';
    if (!/^\+?[0-9]{9,15}$/.test(form.phoneNumber.replace(/\s/g, '')))
      e.phoneNumber = 'Enter a valid phone number';
    if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (form.password.length < 8)
      e.password = 'Password must be at least 8 characters';
    if (form.password !== form.confirmPassword)
      e.confirmPassword = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const { data } = await authService.registerMerchant({
        fullName: form.fullName.trim(),
        phoneNumber: form.phoneNumber.replace(/\s/g, ''),
        email: form.email.trim(),
        password: form.password,
        businessName: form.businessName.trim(),
      });
      await setAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user,
      });
      navigation.navigate('VerifyPhone', {
        phoneNumber: form.phoneNumber.replace(/\s/g, ''),
      });
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ?? 'Registration failed. Please try again.';
      Alert.alert('Registration Failed', msg);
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
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Text style={styles.backText}>← Back</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Merchant Account</Text>
            <Text style={styles.subtitle}>Create your business account</Text>
          </View>

          {/* Form */}
          <View style={styles.card}>
            {[
              { key: 'fullName', label: 'Full Name', placeholder: 'John Doe', keyboard: 'default' },
              { key: 'businessName', label: 'Business Name', placeholder: 'My Logistics Ltd', keyboard: 'default' },
              { key: 'phoneNumber', label: 'Phone Number', placeholder: '+254 700 000 000', keyboard: 'phone-pad' },
              { key: 'email', label: 'Email Address', placeholder: 'you@example.com', keyboard: 'email-address' },
            ].map(({ key, label, placeholder, keyboard }) => (
              <View key={key} style={styles.fieldGroup}>
                <Text style={styles.label}>{label}</Text>
                <TextInput
                  style={[styles.input, errors[key as keyof typeof form] ? styles.inputError : null]}
                  placeholder={placeholder}
                  placeholderTextColor={Colors.textMuted}
                  keyboardType={keyboard as any}
                  value={form[key as keyof typeof form]}
                  onChangeText={set(key as keyof typeof form)}
                  autoCapitalize={key === 'email' ? 'none' : 'words'}
                  autoCorrect={false}
                />
                {errors[key as keyof typeof form] ? (
                  <Text style={styles.errorText}>{errors[key as keyof typeof form]}</Text>
                ) : null}
              </View>
            ))}

            {/* Password */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  style={[styles.input, styles.passwordInput, errors.password ? styles.inputError : null]}
                  placeholder="Min 8 characters"
                  placeholderTextColor={Colors.textMuted}
                  secureTextEntry={!showPassword}
                  value={form.password}
                  onChangeText={set('password')}
                  autoCorrect={false}
                />
                <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword(p => !p)}>
                  <Text style={styles.eyeText}>{showPassword ? '🙈' : '👁️'}</Text>
                </TouchableOpacity>
              </View>
              {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
            </View>

            {/* Confirm Password */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Confirm Password</Text>
              <TextInput
                style={[styles.input, errors.confirmPassword ? styles.inputError : null]}
                placeholder="Re-enter password"
                placeholderTextColor={Colors.textMuted}
                secureTextEntry={!showPassword}
                value={form.confirmPassword}
                onChangeText={set('confirmPassword')}
                autoCorrect={false}
              />
              {errors.confirmPassword ? (
                <Text style={styles.errorText}>{errors.confirmPassword}</Text>
              ) : null}
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, isLoading && styles.primaryBtnDisabled]}
              onPress={handleRegister}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              {isLoading ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Create Merchant Account</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.loginRow}>
            <Text style={styles.loginLabel}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.loginLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  kav: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: Spacing.xl, paddingVertical: Spacing['2xl'] },
  header: { marginBottom: Spacing.xl },
  backBtn: { marginBottom: Spacing.md },
  backText: { ...Typography.bodyMedium, color: Colors.primary, fontWeight: '600' },
  title: { ...Typography.h1, color: Colors.textPrimary, marginBottom: 4 },
  subtitle: { ...Typography.bodyMedium, color: Colors.textSecondary },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    ...Shadows.card,
    marginBottom: Spacing.xl,
  },
  fieldGroup: { marginBottom: Spacing.md },
  label: { ...Typography.labelMedium, color: Colors.textPrimary, marginBottom: Spacing.xs },
  input: {
    height: 50,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    backgroundColor: Colors.white,
  },
  inputError: { borderColor: Colors.error },
  passwordRow: { flexDirection: 'row', alignItems: 'center' },
  passwordInput: { flex: 1 },
  eyeBtn: { position: 'absolute', right: 12, height: 50, justifyContent: 'center' },
  eyeText: { fontSize: 18 },
  errorText: { ...Typography.caption, color: Colors.error, marginTop: 4 },
  primaryBtn: {
    height: 52,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.md,
    ...Shadows.button,
  },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryBtnText: { ...Typography.buttonLarge, color: Colors.white },
  loginRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  loginLabel: { ...Typography.bodySmall, color: Colors.textSecondary },
  loginLink: { ...Typography.bodySmall, color: Colors.primary, fontWeight: '700' },
});
