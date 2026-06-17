/**
 * AppCard — Base card component with design system shadow + radius.
 *
 * Use this as a wrapper for any list item, stat panel, or section
 * so shadow + background + border-radius are always consistent.
 *
 * Usage:
 *   <AppCard>
 *     <AppText variant="h3">Title</AppText>
 *   </AppCard>
 */

import React from 'react';
import { View, ViewStyle, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Shadows, BorderRadius, Spacing } from '@theme';

interface AppCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: number;
  /** Pass onPress to make the card tappable */
  onPress?: () => void;
  /** Optional accent border on the left edge */
  accentColor?: string;
}

export const AppCard: React.FC<AppCardProps> = ({
  children,
  style,
  padding = Spacing.base,
  onPress,
  accentColor,
}) => {
  const containerStyle: ViewStyle[] = [
    styles.card,
    { padding },
    accentColor
      ? { borderLeftWidth: 3, borderLeftColor: accentColor }
      : {},
    style ?? {},
  ];

  if (onPress) {
    return (
      <TouchableOpacity
        style={containerStyle}
        onPress={onPress}
        activeOpacity={0.7}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={containerStyle}>{children}</View>;
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    ...Shadows.card,
  },
});
