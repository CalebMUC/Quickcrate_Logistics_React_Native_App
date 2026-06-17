import { Platform, TextStyle } from 'react-native';

/**
 * Quickcrate Express — Typography Scale
 *
 * Uses system fonts per platform:
 * - Android: Roboto (system default)
 * - iOS: SF Pro (system default)
 *
 * NOTE: Custom fonts (e.g. Inter, Plus Jakarta Sans) can be added
 * in Phase 7 via react-native-font or assets linking.
 */

const fontFamily = Platform.select({
  android: 'Roboto',
  ios: undefined, // SF Pro (system)
  default: undefined,
});

type TypographyScale = Record<string, TextStyle>;

export const Typography: TypographyScale = {
  // ─── Display ──────────────────────────────────────────
  displayLarge: {
    fontFamily,
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 40,
    letterSpacing: -0.5,
  },
  displayMedium: {
    fontFamily,
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 36,
    letterSpacing: -0.3,
  },

  // ─── Headings ─────────────────────────────────────────
  h1: {
    fontFamily,
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 32,
  },
  h2: {
    fontFamily,
    fontSize: 20,
    fontWeight: '600',
    lineHeight: 28,
  },
  h3: {
    fontFamily,
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
  },
  h4: {
    fontFamily,
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  },

  // ─── Body ─────────────────────────────────────────────
  bodyLarge: {
    fontFamily,
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
  },
  bodyMedium: {
    fontFamily,
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
  },
  bodySmall: {
    fontFamily,
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },

  // ─── Labels ───────────────────────────────────────────
  labelLarge: {
    fontFamily,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  labelMedium: {
    fontFamily,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  labelSmall: {
    fontFamily,
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 14,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },

  // ─── Caption ──────────────────────────────────────────
  caption: {
    fontFamily,
    fontSize: 11,
    fontWeight: '400',
    lineHeight: 14,
  },

  // ─── Buttons ──────────────────────────────────────────
  button: {
    fontFamily,
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
    letterSpacing: 0.3,
  },
  buttonSmall: {
    fontFamily,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    letterSpacing: 0.2,
  },

  // ─── Numeric / Data ───────────────────────────────────
  numericLarge: {
    fontFamily,
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  numericMedium: {
    fontFamily,
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 28,
  },
};

export type TypographyVariant = keyof typeof Typography;
