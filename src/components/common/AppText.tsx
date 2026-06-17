/**
 * AppText — Typed typography component.
 *
 * Enforces the design system's type scale. Use `variant` to pick
 * any key from the Typography scale. Defaults to `bodyMedium`.
 *
 * Usage:
 *   <AppText variant="h2" color={Colors.primary}>Hello</AppText>
 */

import React from 'react';
import { Text, TextStyle } from 'react-native';
import { Typography, TypographyVariant, Colors } from '@theme';

interface AppTextProps {
  children: React.ReactNode;
  variant?: TypographyVariant;
  color?: string;
  style?: TextStyle;
  numberOfLines?: number;
  align?: 'left' | 'center' | 'right';
  onPress?: () => void;
}

export const AppText: React.FC<AppTextProps> = ({
  children,
  variant = 'bodyMedium',
  color = Colors.textPrimary,
  style,
  numberOfLines,
  align = 'left',
  onPress,
}) => (
  <Text
    onPress={onPress}
    numberOfLines={numberOfLines}
    style={[
      Typography[variant],
      { color, textAlign: align },
      style,
    ]}
  >
    {children}
  </Text>
);
