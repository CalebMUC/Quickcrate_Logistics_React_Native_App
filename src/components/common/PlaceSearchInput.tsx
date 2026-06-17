/**
 * PlaceSearchInput — Google Places-powered location picker
 *
 * Renders a TextInput. As the user types, it fetches suggestions
 * from Google Places Autocomplete and displays them as a dropdown.
 * When a suggestion is tapped, it resolves the place_id to
 * coordinates, then calls onSelect with everything the parent needs.
 *
 * Usage:
 *   <PlaceSearchInput
 *     placeholder="Pickup address"
 *     onSelect={(result) => {
 *       setPickupCoords({ lat: result.latitude, lng: result.longitude });
 *       setPickupAddress(result.formattedAddress);
 *     }}
 *   />
 */

import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { placesService } from '@services/placesService';
import { PlaceSuggestion } from '@api/mapsApi';
import { PlaceCoordinates } from '@api/mapsApi';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';

// ─── Types ────────────────────────────────────────────────────

export interface PlaceSelectResult extends PlaceCoordinates {}

export interface PlaceSearchInputProps {
  placeholder?: string;
  initialValue?: string;
  error?: string;
  onSelect: (result: PlaceSelectResult) => void;
  onClear?: () => void;
}

// ─── Debounce helper ──────────────────────────────────────────

function useDebounce<T extends (...args: any[]) => void>(fn: T, delay: number): T {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  return useCallback(
    (...args: Parameters<T>) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => fn(...args), delay);
    },
    [fn, delay],
  ) as T;
}

// ─── Component ────────────────────────────────────────────────

const PlaceSearchInput: React.FC<PlaceSearchInputProps> = ({
  placeholder = 'Search location…',
  initialValue = '',
  error,
  onSelect,
  onClear,
}) => {
  const [query, setQuery]               = useState(initialValue);
  const [suggestions, setSuggestions]   = useState<PlaceSuggestion[]>([]);
  const [loading, setLoading]           = useState(false);
  const [selected, setSelected]         = useState(!!initialValue);

  // ── Fetch suggestions (debounced 400 ms) ─────────────────────
  const fetchSuggestions = useCallback(async (input: string) => {
    if (input.length < 2) { setSuggestions([]); return; }
    setLoading(true);
    try {
      const results = await placesService.getSuggestions(input);
      setSuggestions(results);
    } finally {
      setLoading(false);
    }
  }, []);

  const debouncedFetch = useDebounce(fetchSuggestions, 400);

  // ── onChange ─────────────────────────────────────────────────
  const handleChangeText = (text: string) => {
    setQuery(text);
    setSelected(false);
    if (onClear) onClear();
    debouncedFetch(text);
  };

  // ── Suggestion selected ──────────────────────────────────────
  const handleSelect = async (suggestion: PlaceSuggestion) => {
    setQuery(suggestion.description);
    setSuggestions([]);
    setSelected(true);
    setLoading(true);
    try {
      const coords = await placesService.getCoordinates(suggestion.place_id);
      if (coords) onSelect(coords);
    } finally {
      setLoading(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────
  return (
    <View style={styles.wrapper}>
      <View style={[styles.inputRow, error ? styles.inputRowError : null]}>
        <Text style={styles.pinIcon}>📍</Text>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={Colors.textMuted}
          value={query}
          onChangeText={handleChangeText}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
        />
        {loading && (
          <ActivityIndicator
            size="small"
            color={Colors.primary}
            style={styles.spinner}
          />
        )}
        {selected && !loading && (
          <Text style={styles.checkIcon}>✓</Text>
        )}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {suggestions.length > 0 && (
        <View style={styles.dropdown}>
          <FlatList
            data={suggestions}
            keyExtractor={item => item.place_id}
            keyboardShouldPersistTaps="handled"
            scrollEnabled={false}
            renderItem={({ item, index }) => (
              <TouchableOpacity
                style={[
                  styles.suggestionItem,
                  index < suggestions.length - 1 && styles.suggestionDivider,
                ]}
                onPress={() => handleSelect(item)}
                activeOpacity={0.7}
              >
                <Text style={styles.suggestionText} numberOfLines={2}>
                  {item.description}
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>
      )}
    </View>
  );
};

// ─── Styles ───────────────────────────────────────────────────

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.md,
    zIndex: 10,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    height: 48,
    ...Shadows.xs,
  },
  inputRowError: {
    borderColor: Colors.error,
  },
  pinIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  input: {
    flex: 1,
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    paddingVertical: 0,
  },
  spinner: { marginLeft: 8 },
  checkIcon: {
    fontSize: 16,
    color: Colors.success,
    marginLeft: 8,
    fontWeight: '700',
  },
  errorText: {
    ...Typography.caption,
    color: Colors.error,
    marginTop: 4,
    marginLeft: 4,
  },
  dropdown: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    marginTop: 4,
    ...Shadows.card,
    overflow: 'hidden',
  },
  suggestionItem: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
  },
  suggestionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight ?? Colors.border,
  },
  suggestionText: {
    ...Typography.bodySmall,
    color: Colors.textPrimary,
    lineHeight: 20,
  },
});

export default PlaceSearchInput;
