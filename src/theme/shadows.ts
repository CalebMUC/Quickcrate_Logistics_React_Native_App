import { Platform, ViewStyle } from 'react-native';

/**
 * Quickcrate Express — Shadow Presets
 *
 * Uses elevation on Android and shadow* props on iOS.
 * Kept in one place so the card depth language stays consistent.
 */

const shadow = (
  elevation: number,
  color = '#000',
  opacity = 0.1,
): ViewStyle =>
  Platform.select({
    android: { elevation } as ViewStyle,
    ios: {
      shadowColor: color,
      shadowOffset: { width: 0, height: elevation / 2 },
      shadowOpacity: opacity,
      shadowRadius: elevation * 0.8,
    } as ViewStyle,
    default: {} as ViewStyle,
  }) ?? {};

export const Shadows = {
  none: {} as ViewStyle,
  xs: shadow(1, '#000', 0.05),
  sm: shadow(2, '#000', 0.07),
  md: shadow(4, '#000', 0.09),
  lg: shadow(8, '#000', 0.11),
  xl: shadow(16, '#000', 0.13),

  // Component-specific presets
  card: shadow(3, '#0D47A1', 0.07),
  tabBar: shadow(8, '#000', 0.08),
  modal: shadow(24, '#000', 0.18),
  button: shadow(2, '#0D47A1', 0.25),
} as const;
