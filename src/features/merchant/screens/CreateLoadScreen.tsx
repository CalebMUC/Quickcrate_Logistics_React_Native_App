/**
 * CreateLoadScreen — Phase 4
 *
 * 3-step stepper form to create a new freight load.
 *
 * Step 1 — Route      : pickup city/address, delivery city/address, pickup date
 * Step 2 — Cargo      : title, description, weight, vehicle type, offer, flags
 * Step 3 — Confirm    : fare estimate + summary before submitting
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { merchantService } from '@api/merchantService';
import PlaceSearchInput from '@components/common/PlaceSearchInput';
import { DatePickerField } from '@components/common/DatePickerField';
import { VehicleType } from '@api/types';
import { MerchantStackParamList } from '@navigation/types';

type Nav = NativeStackNavigationProp<MerchantStackParamList>;

// ─── City coords (approximate centers — no map picker yet) ────

const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  'Nairobi':   { lat: -1.2921, lng: 36.8219 },
  'Mombasa':   { lat: -4.0435, lng: 39.6682 },
  'Kisumu':    { lat: -0.0917, lng: 34.7679 },
  'Nakuru':    { lat: -0.3031, lng: 36.0800 },
  'Eldoret':   { lat: 0.5143,  lng: 35.2698 },
  'Thika':     { lat: -1.0332, lng: 37.0693 },
  'Malindi':   { lat: -3.2175, lng: 40.1169 },
  'Kitale':    { lat: 1.0154,  lng: 35.0062 },
  'Garissa':   { lat: -0.4532, lng: 39.6401 },
  'Machakos':  { lat: -1.5177, lng: 37.2634 },
};
const CITIES = Object.keys(CITY_COORDS);

// ─── Vehicle types ────────────────────────────────────────────

const VEHICLE_OPTIONS: { label: string; value: VehicleType; icon: string; maxTons: number }[] = [
  { label: 'Pickup Truck',  value: 'PickupTruck',  icon: '🛻', maxTons: 1.5  },
  { label: 'Medium Truck',  value: 'MediumTruck',  icon: '🚛', maxTons: 7    },
  { label: 'Large Rig',     value: 'LargeRig',     icon: '🚚', maxTons: 22   },
  { label: 'Trailer',       value: 'Trailer',      icon: '🚜', maxTons: 40   },
];

// ─── Step Indicator ───────────────────────────────────────────

const Stepper: React.FC<{ step: number }> = ({ step }) => {
  const labels = ['Route', 'Cargo', 'Confirm'];
  return (
    <View style={stepper.row}>
      {labels.map((label, i) => {
        const num = i + 1;
        const done = step > num;
        const active = step === num;
        return (
          <React.Fragment key={label}>
            <View style={stepper.item}>
              <View style={[
                stepper.circle,
                active && stepper.circleActive,
                done && stepper.circleDone,
              ]}>
                {done
                  ? <Text style={stepper.checkText}>✓</Text>
                  : <Text style={[stepper.numText, active && stepper.numTextActive]}>{num}</Text>
                }
              </View>
              <Text style={[stepper.label, (active || done) && stepper.labelActive]}>
                {label}
              </Text>
            </View>
            {i < labels.length - 1 && (
              <View style={[stepper.line, done && stepper.lineDone]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
};
const stepper = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xl, paddingVertical: Spacing.base },
  item: { alignItems: 'center', gap: 4 },
  circle: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: Colors.border, backgroundColor: Colors.surface, justifyContent: 'center', alignItems: 'center' },
  circleActive: { borderColor: Colors.primary, backgroundColor: Colors.primary },
  circleDone: { borderColor: Colors.success, backgroundColor: Colors.success },
  numText: { fontSize: 12, fontWeight: '700', color: Colors.textMuted },
  numTextActive: { color: Colors.white },
  checkText: { fontSize: 12, color: Colors.white, fontWeight: '700' },
  label: { fontSize: 10, color: Colors.textMuted },
  labelActive: { color: Colors.textPrimary, fontWeight: '600' },
  line: { flex: 1, height: 2, backgroundColor: Colors.border, marginBottom: 16 },
  lineDone: { backgroundColor: Colors.success },
});

// ─── Reusable field ───────────────────────────────────────────

interface FieldProps {
  label: string;
  children: React.ReactNode;
  error?: string;
}
const Field: React.FC<FieldProps> = ({ label, children, error }) => (
  <View style={fieldStyles.wrap}>
    <Text style={fieldStyles.label}>{label}</Text>
    {children}
    {error ? <Text style={fieldStyles.error}>{error}</Text> : null}
  </View>
);
const fieldStyles = StyleSheet.create({
  wrap: { marginBottom: Spacing.md },
  label: { ...Typography.labelMedium, color: Colors.textPrimary, marginBottom: 6 },
  error: { ...Typography.caption, color: Colors.error, marginTop: 4 },
});

// ─── City Picker ──────────────────────────────────────────────

interface CityPickerProps {
  value: string;
  onChange: (city: string) => void;
  error?: string;
}
const CityPicker: React.FC<CityPickerProps> = ({ value, onChange, error }) => (
  <View style={cityStyles.wrap}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={cityStyles.row}>
      {CITIES.map(city => (
        <TouchableOpacity
          key={city}
          style={[cityStyles.chip, value === city && cityStyles.chipActive]}
          onPress={() => onChange(city)}
          activeOpacity={0.7}
        >
          <Text style={[cityStyles.chipText, value === city && cityStyles.chipTextActive]}>
            {city}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
    {error ? <Text style={fieldStyles.error}>{error}</Text> : null}
  </View>
);
const cityStyles = StyleSheet.create({
  wrap: { marginBottom: Spacing.md },
  row: { gap: Spacing.sm, paddingBottom: 4 },
  chip: { paddingHorizontal: Spacing.md, paddingVertical: 6, borderRadius: BorderRadius.full, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.surface },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { ...Typography.labelSmall, color: Colors.textSecondary, fontSize: 12 },
  chipTextActive: { color: Colors.white },
});

// ─── Step 1: Route ────────────────────────────────────────────

interface Step1Data {
  pickupCity: string;
  pickupAddress: string;
  pickupLatitude: number;
  pickupLongitude: number;
  deliveryCity: string;
  deliveryAddress: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
  pickupDate: string;   // YYYY-MM-DD
}

interface Step1Errors {
  pickupCity?: string; pickupAddress?: string;
  deliveryCity?: string; deliveryAddress?: string;
  pickupDate?: string;
}

const Step1: React.FC<{
  data: Step1Data;
  onChange: (d: Step1Data) => void;
  onNext: () => void;
}> = ({ data, onChange, onNext }) => {
  const [errors, setErrors] = useState<Step1Errors>({});

  const validate = (): boolean => {
    const e: Step1Errors = {};
    if (!data.pickupCity) e.pickupCity = 'Select a pickup city';
    if (!data.pickupAddress.trim()) e.pickupAddress = 'Pickup address is required';
    if (!data.deliveryCity) e.deliveryCity = 'Select a delivery city';
    if (data.deliveryCity && data.deliveryCity === data.pickupCity)
      e.deliveryCity = 'Pickup and delivery cities must differ';
    if (!data.deliveryAddress.trim()) e.deliveryAddress = 'Delivery address is required';
    if (!data.pickupDate) e.pickupDate = 'Pickup date is required';
    else {
      const d = new Date(data.pickupDate);
      if (isNaN(d.getTime()) || d < new Date(new Date().setHours(0,0,0,0)))
        e.pickupDate = 'Date must be today or in the future';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  return (
    <ScrollView contentContainerStyle={styles.stepContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.stepTitle}>Route Details</Text>
      <Text style={styles.stepSub}>Where is the cargo going?</Text>

      <Field label="Pickup City" error={errors.pickupCity}>
        <CityPicker value={data.pickupCity} onChange={v => onChange({ ...data, pickupCity: v })} error={undefined} />
      </Field>

      <Field label="Pickup Address">
        <PlaceSearchInput
          placeholder="Search pickup location…"
          initialValue={data.pickupAddress}
          error={errors.pickupAddress}
          onSelect={result => onChange({
            ...data,
            pickupAddress: result.formattedAddress,
            pickupLatitude: result.latitude,
            pickupLongitude: result.longitude,
          })}
          onClear={() => onChange({ ...data, pickupLatitude: 0, pickupLongitude: 0 })}
        />
      </Field>

      <Field label="Delivery City" error={errors.deliveryCity}>
        <CityPicker value={data.deliveryCity} onChange={v => onChange({ ...data, deliveryCity: v })} error={undefined} />
      </Field>

      <Field label="Delivery Address">
        <PlaceSearchInput
          placeholder="Search delivery location…"
          initialValue={data.deliveryAddress}
          error={errors.deliveryAddress}
          onSelect={result => onChange({
            ...data,
            deliveryAddress: result.formattedAddress,
            deliveryLatitude: result.latitude,
            deliveryLongitude: result.longitude,
          })}
          onClear={() => onChange({ ...data, deliveryLatitude: 0, deliveryLongitude: 0 })}
        />
      </Field>

      <DatePickerField
        label="Pickup Date"
        value={data.pickupDate ? new Date(data.pickupDate) : null}
        onChange={date => {
          const yyyy = date.getFullYear();
          const mm   = String(date.getMonth() + 1).padStart(2, '0');
          const dd   = String(date.getDate()).padStart(2, '0');
          onChange({ ...data, pickupDate: `${yyyy}-${mm}-${dd}` });
          setErrors(e => ({ ...e, pickupDate: undefined }));
        }}
        error={errors.pickupDate}
        placeholder="Tap to choose a pickup date…"
      />

      <TouchableOpacity style={styles.primaryBtn} onPress={() => validate() && onNext()} activeOpacity={0.85}>
        <Text style={styles.primaryBtnText}>Next: Cargo Details →</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

// ─── Step 2: Cargo ────────────────────────────────────────────

interface Step2Data {
  title: string;
  description: string;
  cargoType: string;
  weightTons: string;
  requiredVehicleType: VehicleType | '';
  offerAmountKES: string;
  isUrgent: boolean;
  requiresInsurance: boolean;
}

interface Step2Errors {
  title?: string; description?: string; cargoType?: string; weightTons?: string;
  requiredVehicleType?: string; offerAmountKES?: string;
}

const Step2: React.FC<{
  data: Step2Data;
  onChange: (d: Step2Data) => void;
  onNext: () => void;
  onBack: () => void;
}> = ({ data, onChange, onNext, onBack }) => {
  const [errors, setErrors] = useState<Step2Errors>({});

  const validate = (): boolean => {
    const e: Step2Errors = {};
    if (!data.title.trim()) e.title = 'Title is required';
    if (!data.description.trim()) e.description = 'Description is required';
    if (!data.cargoType.trim()) e.cargoType = 'Cargo type is required';
    const w = parseFloat(data.weightTons);
    if (isNaN(w) || w <= 0) e.weightTons = 'Enter a valid weight';
    if (!data.requiredVehicleType) e.requiredVehicleType = 'Select a vehicle type';
    const a = parseFloat(data.offerAmountKES);
    if (isNaN(a) || a < 500) e.offerAmountKES = 'Offer must be at least KES 500';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  return (
    <ScrollView contentContainerStyle={styles.stepContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.stepTitle}>Cargo Details</Text>
      <Text style={styles.stepSub}>Tell drivers what you're shipping</Text>

      <Field label="Load Title" error={errors.title}>
        <TextInput
          style={[styles.input, !!errors.title && styles.inputError]}
          placeholder="e.g. Office Furniture – Nairobi to Mombasa"
          placeholderTextColor={Colors.textMuted}
          value={data.title}
          onChangeText={v => onChange({ ...data, title: v })}
        />
      </Field>

      <Field label="Description" error={errors.description}>
        <TextInput
          style={[styles.input, styles.textarea, !!errors.description && styles.inputError]}
          placeholder="Describe what is being transported…"
          placeholderTextColor={Colors.textMuted}
          value={data.description}
          onChangeText={v => onChange({ ...data, description: v })}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />
      </Field>

      <Field label="Cargo Type" error={errors.cargoType}>
        <TextInput
          style={[styles.input, !!errors.cargoType && styles.inputError]}
          placeholder="e.g. Furniture, Electronics, Produce…"
          placeholderTextColor={Colors.textMuted}
          value={data.cargoType}
          onChangeText={v => onChange({ ...data, cargoType: v })}
        />
      </Field>

      <Field label="Weight (tons)" error={errors.weightTons}>
        <TextInput
          style={[styles.input, !!errors.weightTons && styles.inputError]}
          placeholder="e.g. 2.5"
          placeholderTextColor={Colors.textMuted}
          value={data.weightTons}
          onChangeText={v => onChange({ ...data, weightTons: v })}
          keyboardType="decimal-pad"
        />
      </Field>

      <Field label="Required Vehicle Type" error={errors.requiredVehicleType}>
        <View style={styles.vehicleGrid}>
          {VEHICLE_OPTIONS.map(v => (
            <TouchableOpacity
              key={v.value}
              style={[styles.vehicleCard, data.requiredVehicleType === v.value && styles.vehicleCardActive]}
              onPress={() => onChange({ ...data, requiredVehicleType: v.value })}
              activeOpacity={0.7}
            >
              <Text style={styles.vehicleIcon}>{v.icon}</Text>
              <Text style={[styles.vehicleLabel, data.requiredVehicleType === v.value && styles.vehicleLabelActive]}>
                {v.label}
              </Text>
              <Text style={styles.vehicleCap}>≤ {v.maxTons}t</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Field>

      <Field label="Offer Amount (KES)" error={errors.offerAmountKES}>
        <TextInput
          style={[styles.input, !!errors.offerAmountKES && styles.inputError]}
          placeholder="e.g. 15000"
          placeholderTextColor={Colors.textMuted}
          value={data.offerAmountKES}
          onChangeText={v => onChange({ ...data, offerAmountKES: v })}
          keyboardType="number-pad"
        />
      </Field>

      {/* Flags */}
      <View style={styles.flagsRow}>
        {[
          { key: 'isUrgent' as 'isUrgent' | 'requiresInsurance', label: '🚨 Urgent' },
          { key: 'requiresInsurance' as 'isUrgent' | 'requiresInsurance', label: '🛡️ Insurance' },
        ].map(flag => (
          <TouchableOpacity
            key={flag.key}
            style={[styles.flagChip, data[flag.key] && styles.flagChipActive]}
            onPress={() => onChange({ ...data, [flag.key]: !data[flag.key] })}
            activeOpacity={0.7}
          >
            <Text style={[styles.flagText, data[flag.key] && styles.flagTextActive]}>
              {flag.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={() => validate() && onNext()} activeOpacity={0.85}>
          <Text style={styles.primaryBtnText}>Review & Confirm →</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

// ─── Step 3: Confirm ──────────────────────────────────────────

const Step3: React.FC<{
  step1: Step1Data;
  step2: Step2Data;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
}> = ({ step1, step2, onBack, onSubmit, submitting }) => (
  <ScrollView contentContainerStyle={styles.stepContent}>
    <Text style={styles.stepTitle}>Review & Submit</Text>
    <Text style={styles.stepSub}>Confirm the load details before posting</Text>

    {/* Route summary */}
    <View style={styles.summaryCard}>
      <Text style={styles.summaryCardTitle}>🗺️  Route</Text>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>From</Text>
        <Text style={styles.summaryValue}>{step1.pickupCity} — {step1.pickupAddress}</Text>
      </View>
      <View style={styles.summaryDivider} />
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>To</Text>
        <Text style={styles.summaryValue}>{step1.deliveryCity} — {step1.deliveryAddress}</Text>
      </View>
      <View style={styles.summaryDivider} />
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Date</Text>
        <Text style={styles.summaryValue}>{step1.pickupDate}</Text>
      </View>
    </View>

    {/* Cargo summary */}
    <View style={styles.summaryCard}>
      <Text style={styles.summaryCardTitle}>📦  Cargo</Text>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Title</Text>
        <Text style={styles.summaryValue}>{step2.title}</Text>
      </View>
      <View style={styles.summaryDivider} />
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Weight</Text>
        <Text style={styles.summaryValue}>{step2.weightTons} tons</Text>
      </View>
      <View style={styles.summaryDivider} />
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Vehicle</Text>
        <Text style={styles.summaryValue}>
          {VEHICLE_OPTIONS.find(v => v.value === step2.requiredVehicleType)?.label ?? step2.requiredVehicleType}
        </Text>
      </View>
      {(step2.isUrgent || step2.requiresInsurance) && (
        <>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Flags</Text>
            <Text style={styles.summaryValue}>
              {[step2.isUrgent && '🚨 Urgent', step2.requiresInsurance && '🛡️ Insurance'].filter(Boolean).join('  ')}
            </Text>
          </View>
        </>
      )}
    </View>

    {/* Offer */}
    <View style={styles.offerBanner}>
      <Text style={styles.offerLabel}>Your offer to drivers</Text>
      <Text style={styles.offerAmount}>KES {parseFloat(step2.offerAmountKES).toLocaleString()}</Text>
    </View>

    <View style={styles.btnRow}>
      <TouchableOpacity style={styles.backBtn} onPress={onBack} accessibilityLabel="Back" activeOpacity={0.7}>
        <Text style={styles.backBtnText}>← Back</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.primaryBtn, { flex: 1 }, submitting && styles.primaryBtnDisabled]}
        onPress={onSubmit}
        disabled={submitting}
        activeOpacity={0.85}
      >
        {submitting
          ? <ActivityIndicator color={Colors.white} />
          : <Text style={styles.primaryBtnText}>Post Load 🚀</Text>
        }
      </TouchableOpacity>
    </View>
  </ScrollView>
);

// ─── Main Screen ─────────────────────────────────────────────

export const CreateLoadScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const [step1, setStep1] = useState<Step1Data>({
    pickupCity: '',
    pickupAddress: '',
    pickupLatitude: 0,
    pickupLongitude: 0,
    deliveryCity: '',
    deliveryAddress: '',
    deliveryLatitude: 0,
    deliveryLongitude: 0,
    pickupDate: '',
  });

  const [step2, setStep2] = useState<Step2Data>({
    title: '',
    description: '',
    cargoType: '',
    weightTons: '',
    requiredVehicleType: '',
    offerAmountKES: '',
    isUrgent: false,
    requiresInsurance: false,
  });

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      // Use exact Google Places coords if available, fall back to city centres
      const pickupCoords   = step1.pickupLatitude
        ? { lat: step1.pickupLatitude,  lng: step1.pickupLongitude  }
        : (CITY_COORDS[step1.pickupCity]   ?? { lat: 0, lng: 0 });
      const deliveryCoords = step1.deliveryLatitude
        ? { lat: step1.deliveryLatitude, lng: step1.deliveryLongitude }
        : (CITY_COORDS[step1.deliveryCity] ?? { lat: 0, lng: 0 });

      const payload = {
        title:                step2.title.trim(),
        description:          step2.description.trim(),
        cargoType:            step2.cargoType.trim(),
        pickupCity:           step1.pickupCity,
        pickupLocation:       step1.pickupAddress.trim(),
        pickupLatitude:       pickupCoords.lat,
        pickupLongitude:      pickupCoords.lng,
        deliveryCity:         step1.deliveryCity,
        deliveryLocation:     step1.deliveryAddress.trim(),
        deliveryLatitude:     deliveryCoords.lat,
        deliveryLongitude:    deliveryCoords.lng,
        weightTons:           parseFloat(step2.weightTons),
        requiredVehicleType:  step2.requiredVehicleType as VehicleType,
        offerAmountKES:       parseFloat(step2.offerAmountKES),
        pickupDate:           new Date(step1.pickupDate).toISOString(),
        isUrgent:             step2.isUrgent,
        requiresInsurance:    step2.requiresInsurance,
      };
      console.log('[CreateLoad] Payload:', JSON.stringify(payload, null, 2));
      const { data } = await merchantService.createLoad(payload);

      Alert.alert(
        '🎉 Load Posted!',
        `Your load has been published.\nTracking code: ${data.trackingCode}`,
        [{ text: 'View Loads', onPress: () => navigation.navigate('MerchantTabs', { screen: 'Loads' }) }],
      );
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'Failed to create load. Please try again.';
      Alert.alert('Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top bar */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => step > 1 ? setStep(step - 1) : navigation.goBack()} activeOpacity={0.7}>
            <Text style={styles.topBarBack}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>New Load</Text>
          <View style={{ width: 50 }} />
        </View>

        <Stepper step={step} />

        {step === 1 && <Step1 data={step1} onChange={setStep1} onNext={() => setStep(2)} />}
        {step === 2 && <Step2 data={step2} onChange={setStep2} onNext={() => setStep(3)} onBack={() => setStep(1)} />}
        {step === 3 && <Step3 step1={step1} step2={step2} onBack={() => setStep(2)} onSubmit={handleSubmit} submitting={submitting} />}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// ─── Styles ──────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    ...Shadows.xs,
  },
  topBarBack: { ...Typography.bodyMedium, color: Colors.primary, fontWeight: '600', width: 50 },
  topBarTitle: { ...Typography.h3, color: Colors.textPrimary, fontSize: 16 },

  stepContent: { padding: Spacing.base, paddingBottom: 40 },
  stepTitle: { ...Typography.h2, color: Colors.textPrimary, marginBottom: 4 },
  stepSub: { ...Typography.bodyMedium, color: Colors.textSecondary, marginBottom: Spacing.xl },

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
  textarea: { height: 90, paddingTop: Spacing.sm },
  inputError: { borderColor: Colors.error },

  vehicleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  vehicleCard: {
    flex: 1,
    minWidth: '44%',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.md,
    alignItems: 'center',
    gap: 4,
  },
  vehicleCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryPale },
  vehicleIcon: { fontSize: 24 },
  vehicleLabel: { ...Typography.labelSmall, color: Colors.textPrimary, textAlign: 'center', fontSize: 12 },
  vehicleLabelActive: { color: Colors.primary },
  vehicleCap: { fontSize: 10, color: Colors.textMuted },

  flagsRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  flagChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  flagChipActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryPale },
  flagText: { ...Typography.labelSmall, color: Colors.textSecondary, fontSize: 13 },
  flagTextActive: { color: Colors.primary },

  btnRow: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md },
  primaryBtn: {
    height: 52,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.button,
  },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryBtnText: { ...Typography.button, color: Colors.white, fontWeight: '700' },
  backBtn: {
    height: 52,
    paddingHorizontal: Spacing.base,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backBtnText: { ...Typography.labelMedium, color: Colors.textSecondary },

  summaryCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.base,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  summaryCardTitle: { ...Typography.labelMedium, color: Colors.textSecondary, marginBottom: Spacing.sm, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: Spacing.sm, gap: Spacing.md },
  summaryLabel: { ...Typography.bodySmall, color: Colors.textMuted, width: 60 },
  summaryValue: { ...Typography.bodyMedium, color: Colors.textPrimary, flex: 1, textAlign: 'right' },
  summaryDivider: { height: 1, backgroundColor: Colors.borderLight },

  offerBanner: {
    backgroundColor: Colors.primaryPale,
    borderRadius: BorderRadius.lg,
    padding: Spacing.base,
    marginBottom: Spacing.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  offerLabel: { ...Typography.bodyMedium, color: Colors.textSecondary },
  offerAmount: { ...Typography.h2, color: Colors.primary },
});
