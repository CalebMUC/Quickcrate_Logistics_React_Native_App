/**
 * AddTruckScreen — Phase 5
 *
 * Form to register a new truck via POST /driver/trucks.
 * Fields: plateNumber, vehicleType, capacityTons, make, model,
 *         year, color, insuranceCompany, insurancePolicyNumber,
 *         insuranceExpiryDate (YYYY-MM-DD).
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
  Alert,
  ActivityIndicator,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { driverService } from '@api/driverService';
import { VehicleType } from '@api/types';
import { DriverStackParamList } from '@navigation/types';

type Props = NativeStackScreenProps<DriverStackParamList, 'AddTruck'>;

const VEHICLE_TYPES: { label: string; value: VehicleType }[] = [
  { label: 'Pickup Truck', value: 'PickupTruck' },
  { label: 'Medium Truck', value: 'MediumTruck' },
  { label: 'Large Rig',    value: 'LargeRig'    },
  { label: 'Trailer',      value: 'Trailer'      },
];

// ─── Field Component ─────────────────────────────────────────

const Field: React.FC<{
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad';
  required?: boolean;
  hint?: string;
}> = ({ label, value, onChangeText, placeholder, keyboardType = 'default', required, hint }) => (
  <View style={styles.fieldWrapper}>
    <Text style={styles.fieldLabel}>{label}{required ? ' *' : ''}</Text>
    {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    <TextInput
      style={styles.input}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={Colors.textMuted}
      keyboardType={keyboardType}
      autoCapitalize="characters"
    />
  </View>
);

// ─── Main Screen ─────────────────────────────────────────────

export const AddTruckScreen: React.FC<Props> = ({ navigation }) => {
  const [plateNumber,            setPlateNumber]            = useState('');
  const [vehicleType,            setVehicleType]            = useState<VehicleType>('MediumTruck');
  const [capacityTons,           setCapacityTons]           = useState('');
  const [make,                   setMake]                   = useState('');
  const [model,                  setModel]                  = useState('');
  const [year,                   setYear]                   = useState('');
  const [color,                  setColor]                  = useState('');
  const [insuranceCompany,       setInsuranceCompany]       = useState('');
  const [insurancePolicyNumber,  setInsurancePolicyNumber]  = useState('');
  const [insuranceExpiryDate,    setInsuranceExpiryDate]    = useState(''); // YYYY-MM-DD
  const [submitting, setSubmitting] = useState(false);

  const validate = (): string | null => {
    if (!plateNumber.trim()) return 'Plate number is required.';
    if (!capacityTons.trim() || isNaN(Number(capacityTons))) return 'Capacity must be a valid number.';
    if (!make.trim()) return 'Truck make is required.';
    if (!model.trim()) return 'Truck model is required.';
    const yearNum = Number(year);
    if (!year.trim() || isNaN(yearNum) || yearNum < 1990 || yearNum > new Date().getFullYear() + 1) return 'Enter a valid year (1990 – present).';
    if (!color.trim()) return 'Color is required.';
    if (!insuranceCompany.trim()) return 'Insurance company is required.';
    if (!insuranceExpiryDate.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(insuranceExpiryDate)) return 'Insurance expiry must be YYYY-MM-DD format.';
    if (new Date(insuranceExpiryDate) < new Date()) return 'Insurance expiry date is in the past.';
    return null;
  };

  const handleSubmit = async () => {
    const err = validate();
    if (err) { Alert.alert('Validation Error', err); return; }

    setSubmitting(true);
    try {
      await driverService.addTruck({
        plateNumber:           plateNumber.trim().toUpperCase(),
        vehicleType,
        capacityTons:          parseFloat(capacityTons),
        make:                  make.trim(),
        model:                 model.trim(),
        year:                  parseInt(year, 10),
        color:                 color.trim(),
        insuranceCompany:      insuranceCompany.trim(),
        insurancePolicyNumber: insurancePolicyNumber.trim() || undefined,
        insuranceExpiryDate:   insuranceExpiryDate.trim(),
      });
      Alert.alert('Truck Registered! 🚛', 'Your truck has been submitted for verification.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (ex: any) {
      Alert.alert('Error', ex?.response?.data?.message ?? 'Could not register truck. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Add Truck</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

        {/* Vehicle type selector */}
        <View style={styles.fieldWrapper}>
          <Text style={styles.fieldLabel}>Vehicle Type *</Text>
          <View style={styles.typeGrid}>
            {VEHICLE_TYPES.map(vt => (
              <TouchableOpacity
                key={vt.value}
                style={[styles.typeChip, vehicleType === vt.value && styles.typeChipActive]}
                onPress={() => setVehicleType(vt.value)}
                activeOpacity={0.75}
              >
                <Text style={[styles.typeChipText, vehicleType === vt.value && styles.typeChipTextActive]}>
                  {vt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Field label="Plate Number"       value={plateNumber}           onChangeText={setPlateNumber}           placeholder="KCA 123A"          required />
        <Field label="Capacity (tons)"    value={capacityTons}          onChangeText={setCapacityTons}          placeholder="5"                 keyboardType="decimal-pad" required />
        <Field label="Make"               value={make}                  onChangeText={setMake}                  placeholder="Isuzu"             required />
        <Field label="Model"              value={model}                 onChangeText={setModel}                 placeholder="FRR"               required />
        <Field label="Year"               value={year}                  onChangeText={setYear}                  placeholder="2019"              keyboardType="numeric" required />
        <Field label="Color"              value={color}                 onChangeText={setColor}                 placeholder="White"             required />
        <Field label="Insurance Company"  value={insuranceCompany}      onChangeText={setInsuranceCompany}      placeholder="Jubilee Insurance" required />
        <Field label="Policy Number"      value={insurancePolicyNumber} onChangeText={setInsurancePolicyNumber} placeholder="Optional" />
        <Field
          label="Insurance Expiry Date"
          value={insuranceExpiryDate}
          onChangeText={setInsuranceExpiryDate}
          placeholder="YYYY-MM-DD"
          hint="Format: 2026-12-31"
          required
        />

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            ℹ️ Your truck will be reviewed by an admin before it appears in the system. You will be notified once verified.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.65 }]}
          onPress={handleSubmit}
          disabled={submitting}
          activeOpacity={0.85}
        >
          {submitting
            ? <ActivityIndicator color={Colors.white} />
            : <Text style={styles.submitBtnText}>Register Truck →</Text>
          }
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
};

// ─── Styles ──────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.surface, paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, ...Shadows.xs },
  backBtn: { ...Typography.bodyMedium, color: Colors.primary, fontWeight: '600', width: 60 },
  topBarTitle: { ...Typography.labelLarge, color: Colors.textPrimary, flex: 1, textAlign: 'center' },

  content: { padding: Spacing.base, paddingBottom: 40, gap: Spacing.sm },

  fieldWrapper: { gap: 4 },
  fieldLabel: { ...Typography.labelMedium, color: Colors.textPrimary, fontWeight: '600' },
  fieldHint: { ...Typography.caption, color: Colors.textMuted },
  input: {
    height: 48,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    backgroundColor: Colors.white,
  },

  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: 4 },
  typeChip: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: BorderRadius.md, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.surface },
  typeChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  typeChipText: { ...Typography.labelSmall, color: Colors.textSecondary },
  typeChipTextActive: { color: Colors.white },

  infoBox: { backgroundColor: Colors.primaryPale, borderRadius: BorderRadius.md, padding: Spacing.md },
  infoText: { ...Typography.bodySmall, color: Colors.textSecondary, lineHeight: 18 },

  submitBtn: { height: 56, backgroundColor: Colors.primary, borderRadius: BorderRadius.md, justifyContent: 'center', alignItems: 'center', ...Shadows.button, marginTop: Spacing.sm },
  submitBtnText: { ...Typography.labelLarge, color: Colors.white, fontWeight: '700' },
});
