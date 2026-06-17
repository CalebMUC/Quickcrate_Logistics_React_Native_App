/**
 * PlaceholderScreen — Shown for screens not yet built.
 *
 * Each tab/screen shows which phase it will be implemented in
 * so the client can see the full navigation structure working
 * even before all screens are complete.
 */

import React from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { Colors, Typography, Spacing, BorderRadius } from '@theme';

interface Props {
  title: string;
  icon?: string;
  /** Phase number when this screen will be implemented */
  phase?: number;
}

export const PlaceholderScreen: React.FC<Props> = ({
  title,
  icon = '🚧',
  phase,
}) => (
  <SafeAreaView style={styles.safe}>
    <View style={styles.container}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={styles.title}>{title}</Text>
      {phase !== undefined && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Phase {phase}</Text>
        </View>
      )}
    </View>
  </SafeAreaView>
);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing['2xl'],
  },
  icon: {
    fontSize: 52,
    marginBottom: Spacing.base,
  },
  title: {
    ...Typography.h2,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  badge: {
    marginTop: Spacing.sm,
    backgroundColor: Colors.primaryPale,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  badgeText: {
    ...Typography.labelMedium,
    color: Colors.primary,
  },
});
