/**
 * UploadProofScreen — Phase 5
 *
 * Allows the driver to attach delivery proof notes.
 * Photo capture will be implemented in Phase 6 via
 * react-native-image-picker. For now this captures a
 * text note and submits it via PATCH trip status with
 * a note field (or a simple Alert that confirms).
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
import { DriverStackParamList } from '@navigation/types';

type Props = NativeStackScreenProps<DriverStackParamList, 'UploadProof'>;

export const UploadProofScreen: React.FC<Props> = ({ navigation, route }) => {
  const { loadId } = route.params;
  const [note, setNote]       = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!note.trim()) {
      Alert.alert('Note Required', 'Please add a delivery note before submitting.');
      return;
    }
    setSubmitting(true);
    // Phase 6: upload image to storage + POST to /driver/trips/:id/proof
    // For now we simulate a brief delay
    setTimeout(() => {
      setSubmitting(false);
      Alert.alert(
        'Proof Submitted',
        'Your delivery note has been recorded. Photo attachment will be available in Phase 6.',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    }, 800);
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Upload Proof</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Photo placeholder */}
        <View style={styles.photoPlaceholder}>
          <Text style={styles.photoIcon}>📷</Text>
          <Text style={styles.photoTitle}>Camera — Phase 6</Text>
          <Text style={styles.photoSub}>
            Photo upload via react-native-image-picker will be added in Phase 6.
            For now submit a text note below.
          </Text>
        </View>

        {/* Delivery note */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Delivery Note *</Text>
          <TextInput
            style={styles.textarea}
            placeholder="Describe the delivery — who received it, condition of cargo, any issues…"
            placeholderTextColor={Colors.textMuted}
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />
        </View>

        {/* Load ID info */}
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>Load ID: {loadId}</Text>
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.65 }]}
          onPress={handleSubmit}
          disabled={submitting}
          activeOpacity={0.85}
        >
          {submitting
            ? <ActivityIndicator color={Colors.white} />
            : <Text style={styles.submitBtnText}>Submit Proof →</Text>
          }
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.surface, paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, ...Shadows.xs },
  backBtn: { ...Typography.bodyMedium, color: Colors.primary, fontWeight: '600', width: 60 },
  topBarTitle: { ...Typography.labelLarge, color: Colors.textPrimary, flex: 1, textAlign: 'center' },

  content: { padding: Spacing.base, paddingBottom: 40, gap: Spacing.base },

  photoPlaceholder: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    ...Shadows.xs,
  },
  photoIcon: { fontSize: 52, marginBottom: Spacing.sm },
  photoTitle: { ...Typography.labelLarge, color: Colors.textPrimary, marginBottom: Spacing.xs },
  photoSub: { ...Typography.bodySmall, color: Colors.textMuted, textAlign: 'center', lineHeight: 18 },

  card: { backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, padding: Spacing.base, ...Shadows.xs },
  cardTitle: { ...Typography.labelMedium, color: Colors.textPrimary, fontWeight: '700', marginBottom: Spacing.sm },
  textarea: {
    minHeight: 120,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
  },

  infoBox: { backgroundColor: Colors.primaryPale, borderRadius: BorderRadius.sm, padding: Spacing.sm },
  infoText: { ...Typography.caption, color: Colors.primary },

  submitBtn: { height: 56, backgroundColor: Colors.primary, borderRadius: BorderRadius.md, justifyContent: 'center', alignItems: 'center', ...Shadows.button },
  submitBtnText: { ...Typography.labelLarge, color: Colors.white, fontWeight: '700' },
});
