/**
 * DatePickerField
 *
 * A cross-platform date picker that shows a native OS date picker.
 * - Android: opens the native date-picker dialog inline
 * - iOS: shows a modal with a native spinner and a "Done" button
 *
 * Props:
 *   label      — field label rendered above the tappable button
 *   value      — currently selected date (JS Date object or null)
 *   onChange   — called with the new Date when the user confirms
 *   minDate    — optional minimum selectable date (default: today)
 *   maxDate    — optional maximum selectable date
 *   error      — validation error string
 *   placeholder — text shown when no date is selected
 */

import React, { useState } from 'react';
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';

export interface DatePickerFieldProps {
  label: string;
  value: Date | null;
  onChange: (date: Date) => void;
  minDate?: Date;
  maxDate?: Date;
  error?: string;
  placeholder?: string;
}

export const DatePickerField: React.FC<DatePickerFieldProps> = ({
  label,
  value,
  onChange,
  minDate = new Date(new Date().setHours(0, 0, 0, 0)),
  maxDate,
  error,
  placeholder = 'Select a date…',
}) => {
  const [show, setShow] = useState(false);
  // Temp holder so iOS "Cancel" doesn't mutate parent state
  const [tempDate, setTempDate] = useState<Date>(value ?? minDate);

  const displayText = value
    ? value.toLocaleDateString('en-GB', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : placeholder;

  // ── Android: fires onChange immediately on selection ─────────
  const onAndroidChange = (_: DateTimePickerEvent, selected?: Date) => {
    setShow(false);
    if (selected) onChange(selected);
  };

  // ── iOS: accumulate in tempDate, commit on "Done" ────────────
  const onIosChange = (_: DateTimePickerEvent, selected?: Date) => {
    if (selected) setTempDate(selected);
  };

  const confirmIos = () => {
    setShow(false);
    onChange(tempDate);
  };

  const cancelIos = () => {
    setShow(false);
    setTempDate(value ?? minDate);
  };

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>

      <TouchableOpacity
        style={[styles.trigger, error ? styles.triggerError : null]}
        onPress={() => {
          setTempDate(value ?? minDate);
          setShow(true);
        }}
        activeOpacity={0.75}
      >
        <Text style={[styles.triggerText, !value && styles.placeholderText]}>
          📅  {displayText}
        </Text>
      </TouchableOpacity>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {/* Android inline dialog */}
      {Platform.OS === 'android' && show && (
        <DateTimePicker
          value={value ?? minDate}
          mode="date"
          display="default"
          minimumDate={minDate}
          maximumDate={maxDate}
          onChange={onAndroidChange}
        />
      )}

      {/* iOS modal with Done / Cancel */}
      {Platform.OS === 'ios' && (
        <Modal transparent visible={show} animationType="slide">
          <View style={styles.iosOverlay}>
            <View style={styles.iosSheet}>
              <View style={styles.iosToolbar}>
                <TouchableOpacity onPress={cancelIos} style={styles.iosToolbarBtn}>
                  <Text style={styles.iosCancelText}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.iosTitle}>{label}</Text>
                <TouchableOpacity onPress={confirmIos} style={styles.iosToolbarBtn}>
                  <Text style={styles.iosDoneText}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={tempDate}
                mode="date"
                display="spinner"
                minimumDate={minDate}
                maximumDate={maxDate}
                onChange={onIosChange}
                style={styles.iosPicker}
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { marginBottom: Spacing.md },

  label: {
    ...Typography.labelMedium,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },

  trigger: {
    height: 50,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  triggerError: { borderColor: Colors.error },
  triggerText: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    flex: 1,
  },
  placeholderText: { color: Colors.textMuted },

  errorText: {
    ...Typography.caption,
    color: Colors.error,
    marginTop: 4,
  },

  // iOS modal
  iosOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  iosSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingBottom: Spacing['2xl'],
    ...Shadows.card,
  },
  iosToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  iosToolbarBtn: { paddingHorizontal: Spacing.sm },
  iosTitle: { ...Typography.labelMedium, color: Colors.textPrimary },
  iosCancelText: { ...Typography.bodyMedium, color: Colors.textSecondary },
  iosDoneText: { ...Typography.bodyMedium, color: Colors.primary, fontWeight: '700' },
  iosPicker: { height: 200 },
});
