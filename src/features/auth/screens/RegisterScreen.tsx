/**
 * RegisterScreen — Unified Registration
 *
 * A single screen with a Merchant / Driver toggle at the top.
 * Replaces the two separate RegisterMerchantScreen / RegisterDriverScreen
 * entry points that were accessible from LoginScreen.
 */

import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '@navigation/types';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { authService } from '@api/authService';
import { useAuthStore } from '@store/authStore';
import { VehicleType } from '@api/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

type Role = 'Merchant' | 'Driver';

const VEHICLE_TYPES: { label: string; value: VehicleType; icon: string }[] = [
  { label: 'Pickup Truck', value: 'PickupTruck', icon: '🛻' },
  { label: 'Medium Truck', value: 'MediumTruck', icon: '🚛' },
  { label: 'Large Rig',    value: 'LargeRig',    icon: '🚚' },
  { label: 'Trailer',      value: 'Trailer',      icon: '🚜' },
];

const EMPTY_FORM = {
  fullName:        '',
  phoneNumber:     '',
  email:           '',
  password:        '',
  confirmPassword: '',
  businessName:    '',
};

type FormKey = keyof typeof EMPTY_FORM;
type Errors  = Partial<typeof EMPTY_FORM> & { vehicleType?: string };

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const { isLoading, setLoading } = useAuthStore();

  const [role, setRole]               = useState<Role>('Merchant');
  const [form, setForm]               = useState(EMPTY_FORM);
  const [vehicleType, setVehicleType] = useState<VehicleType | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors]           = useState<Errors>({});

  // ── Helpers ────────────────────────────────────────────────

  const set = (key: FormKey) => (value: string) => {
    setForm(f => ({ ...f, [key]: value }));
    if (errors[key]) setErrors(e => ({ ...e, [key]: undefined }));
  };

  const switchRole = (r: Role) => {
    setRole(r);
    setForm(EMPTY_FORM);
    setVehicleType(null);
    setErrors({});
  };

  // ── Validation ─────────────────────────────────────────────

  const validate = (): boolean => {
    const e: Errors = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required';
    if (role === 'Merchant' && !form.businessName.trim())
      e.businessName = 'Business name is required';
    if (!/^\+?[0-9]{9,15}$/.test(form.phoneNumber.replace(/\s/g, '')))
      e.phoneNumber = 'Enter a valid phone number';
    if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (form.password.length < 8) e.password = 'Password must be at least 8 characters';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    if (role === 'Driver' && !vehicleType) e.vehicleType = 'Please select a vehicle type';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Submit ────────────────────────────────────────────────

  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const phone = form.phoneNumber.replace(/\s/g, '');
      const { data } =
        role === 'Merchant'
          ? await authService.registerMerchant({
              fullName:     form.fullName.trim(),
              phoneNumber:  phone,
              email:        form.email.trim(),
              password:     form.password,
              businessName: form.businessName.trim(),
            })
          : await authService.registerDriver({
              fullName:    form.fullName.trim(),
              phoneNumber: phone,
              email:       form.email.trim(),
              password:    form.password,
              vehicleType: vehicleType!,
            });

      // Do NOT call setAuth here — wait until phone is verified.
      // Navigate to OTP screen; setAuth is called there after successful verification.
      navigation.navigate('VerifyPhone', { phoneNumber: form.phoneNumber.replace(/\s/g, '') });
    } catch (err: any) {
      Alert.alert(
        'Registration Failed',
        err?.response?.data?.message ?? 'Registration failed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  // ── Render ────────────────────────────────────────────────

  const accentColor = role === 'Merchant' ? Colors.primary : Colors.accent;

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
          {/* Back */}
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>

          {/* Header */}
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join Quickcrate Express today</Text>

          {/* Role toggle */}
          <View style={styles.toggleContainer}>
            {(['Merchant', 'Driver'] as Role[]).map(r => (
              <TouchableOpacity
                key={r}
                style={[
                  styles.toggleBtn,
                  role === r && { backgroundColor: accentColor },
                ]}
                onPress={() => switchRole(r)}
                activeOpacity={0.8}
              >
                <Text style={[styles.toggleBtnText, role === r && styles.toggleBtnTextActive]}>
                  {r === 'Merchant' ? '🏢  Merchant' : '🚛  Driver'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Form card */}
          <View style={styles.card}>

            {/* Common fields */}
            <Field label="Full Name" placeholder="John Doe" keyboardType="default"
              value={form.fullName} onChange={set('fullName')} error={errors.fullName} />

            {role === 'Merchant' && (
              <Field label="Business Name" placeholder="My Logistics Ltd" keyboardType="default"
                value={form.businessName} onChange={set('businessName')} error={errors.businessName} capitalize="words" />
            )}

            <Field label="Phone Number" placeholder="+254 700 000 000" keyboardType="phone-pad"
              value={form.phoneNumber} onChange={set('phoneNumber')} error={errors.phoneNumber} capitalize="none" />

            <Field label="Email Address" placeholder="you@example.com" keyboardType="email-address"
              value={form.email} onChange={set('email')} error={errors.email} capitalize="none" />

            {/* Vehicle type — Driver only */}
            {role === 'Driver' && (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Vehicle Type</Text>
                <View style={styles.vehicleGrid}>
                  {VEHICLE_TYPES.map(v => (
                    <TouchableOpacity
                      key={v.value}
                      style={[
                        styles.vehicleCard,
                        vehicleType === v.value && styles.vehicleCardSelected,
                      ]}
                      onPress={() => { setVehicleType(v.value); setErrors(e => ({ ...e, vehicleType: undefined })); }}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.vehicleIcon}>{v.icon}</Text>
                      <Text style={[styles.vehicleLabel, vehicleType === v.value && styles.vehicleLabelSelected]}>
                        {v.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {errors.vehicleType ? <Text style={styles.errorText}>{errors.vehicleType}</Text> : null}
              </View>
            )}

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
              {errors.confirmPassword ? <Text style={styles.errorText}>{errors.confirmPassword}</Text> : null}
            </View>

            {/* Submit */}
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: accentColor }, isLoading && styles.primaryBtnDisabled]}
              onPress={handleRegister}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              {isLoading
                ? <ActivityIndicator color={Colors.white} />
                : <Text style={styles.primaryBtnText}>Create {role} Account</Text>
              }
            </TouchableOpacity>
          </View>

          {/* Sign-in link */}
          <View style={styles.loginRow}>
            <Text style={styles.loginLabel}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={[styles.loginLink, { color: accentColor }]}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// ─── Reusable Field ───────────────────────────────────────────

interface FieldProps {
  label: string;
  placeholder: string;
  keyboardType: 'default' | 'phone-pad' | 'email-address';
  value: string;
  onChange: (v: string) => void;
  error?: string;
  capitalize?: 'none' | 'sentences' | 'words' | 'characters';
}

const Field: React.FC<FieldProps> = ({
  label, placeholder, keyboardType, value, onChange, error, capitalize = 'words',
}) => (
  <View style={styles.fieldGroup}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      style={[styles.input, error ? styles.inputError : null]}
      placeholder={placeholder}
      placeholderTextColor={Colors.textMuted}
      keyboardType={keyboardType}
      value={value}
      onChangeText={onChange}
      autoCapitalize={capitalize}
      autoCorrect={false}
    />
    {error ? <Text style={styles.errorText}>{error}</Text> : null}
  </View>
);

// ─── Styles ───────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe:     { flex: 1, backgroundColor: Colors.background },
  kav:      { flex: 1 },
  scroll:   { flexGrow: 1, paddingHorizontal: Spacing.xl, paddingVertical: Spacing['2xl'] },
  backBtn:  { marginBottom: Spacing.lg },
  backText: { ...Typography.bodyMedium, color: Colors.primary, fontWeight: '600' },
  title:    { ...Typography.h1, color: Colors.textPrimary, marginBottom: 4 },
  subtitle: { ...Typography.bodyMedium, color: Colors.textSecondary, marginBottom: Spacing.xl },

  // Toggle pill
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.border,
    borderRadius: BorderRadius.lg,
    padding: 4,
    marginBottom: Spacing.xl,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  toggleBtnText: {
    ...Typography.buttonMedium,
    color: Colors.textSecondary,
  },
  toggleBtnTextActive: {
    color: Colors.white,
    fontWeight: '700',
  },

  // Card & fields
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
  errorText:  { ...Typography.caption, color: Colors.error, marginTop: 4 },

  // Vehicle picker
  vehicleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  vehicleCard: {
    width: '47%',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  vehicleCardSelected:  { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  vehicleIcon:          { fontSize: 28, marginBottom: 6 },
  vehicleLabel:         { ...Typography.bodySmall, color: Colors.textSecondary, textAlign: 'center' },
  vehicleLabelSelected: { color: Colors.accent, fontWeight: '700' },

  // Password
  passwordRow:  { flexDirection: 'row', alignItems: 'center' },
  passwordInput: { flex: 1 },
  eyeBtn:  { position: 'absolute', right: 12, height: 50, justifyContent: 'center' },
  eyeText: { fontSize: 18 },

  // Submit
  primaryBtn: {
    height: 52,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.md,
    ...Shadows.button,
  },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryBtnText: { ...Typography.buttonLarge, color: Colors.white },

  // Footer
  loginRow:   { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  loginLabel: { ...Typography.bodySmall, color: Colors.textSecondary },
  loginLink:  { ...Typography.bodySmall, fontWeight: '700' },
});
