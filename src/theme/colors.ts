/**
 * Quickcrate Express — Color Palette
 *
 * Design inspiration: Meta Business Suite
 * — Clean whites, professional blues, accent orange for logistics energy
 */

export const Colors = {
  // ─── Brand Primary (Logistics Navy) ─────────────────────
  primary: '#0D47A1',       // Deep authority blue
  primaryMedium: '#1565C0', // Mid blue (pressed states)
  primaryLight: '#1976D2',  // Light blue (ripple/hover)
  primaryPale: '#E3F2FD',   // Very light tint (backgrounds)

  // ─── Accent (Action Orange) ──────────────────────────────
  accent: '#E65100',        // Rich logistics orange
  accentMedium: '#F57C00',  // Mid orange
  accentLight: '#FFF3E0',   // Light tint

  // ─── Semantic: Success ───────────────────────────────────
  success: '#2E7D32',
  successMedium: '#388E3C',
  successLight: '#E8F5E9',

  // ─── Semantic: Warning ───────────────────────────────────
  warning: '#F57C00',
  warningLight: '#FFF8E1',

  // ─── Semantic: Error ─────────────────────────────────────
  error: '#C62828',
  errorMedium: '#D32F2F',
  errorLight: '#FFEBEE',

  // ─── Semantic: Info ──────────────────────────────────────
  info: '#0277BD',
  infoLight: '#E1F5FE',

  // ─── Base ────────────────────────────────────────────────
  white: '#FFFFFF',
  black: '#000000',

  // ─── Backgrounds ─────────────────────────────────────────
  background: '#F4F6F9',        // App shell background
  surface: '#FFFFFF',           // Card / panel surface
  surfaceSecondary: '#F0F2F5',  // Subtle secondary surfaces
  overlay: 'rgba(0,0,0,0.5)',   // Modal overlays

  // ─── Text ────────────────────────────────────────────────
  textPrimary: '#1C1E21',    // High-emphasis
  textSecondary: '#65676B',  // Medium-emphasis
  textMuted: '#90949C',      // Low-emphasis / placeholders
  textInverse: '#FFFFFF',    // Text on dark backgrounds
  textAccent: '#0D47A1',     // Tappable / link text

  // ─── Borders & Dividers ──────────────────────────────────
  border: '#E4E6EA',
  borderLight: '#F0F2F5',
  divider: '#DADDE1',

  // ─── Load Status Chips ───────────────────────────────────
  statusDraft: '#546E7A',
  statusPublished: '#0277BD',
  statusMatched: '#6A1B9A',
  statusConfirmed: '#1565C0',
  statusInTransit: '#E65100',
  statusDelivered: '#2E7D32',
  statusCompleted: '#1B5E20',
  statusCancelled: '#C62828',
  statusDisputed: '#B71C1C',

  // ─── Tab / Navigation ────────────────────────────────────
  tabActive: '#0D47A1',
  tabInactive: '#90949C',
  tabBackground: '#FFFFFF',
} as const;

export type ColorKey = keyof typeof Colors;
