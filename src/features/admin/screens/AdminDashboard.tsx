/**
 * AdminDashboard — Phase 1 Skeleton (Mobile Lite)
 *
 * Layout:
 *   Header (admin greeting)
 *   Stats row (Pending Drivers | Pending Trucks)
 *   Quick action cards
 */

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { useAuthStore } from '@store/authStore';
import { AppCard } from '@components/common/AppCard';
import { AppText } from '@components/common/AppText';

// ─── Stat Card ────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: string | number;
  accentColor: string;
  icon: string;
}

const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  accentColor,
  icon,
}) => (
  <View style={[styles.statCard, { borderTopColor: accentColor }]}>
    <Text style={styles.statIcon}>{icon}</Text>
    <Text style={[styles.statValue, { color: accentColor }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

// ─── Main Screen ─────────────────────────────────────────────

export const AdminDashboard: React.FC = () => {
  const { user } = useAuthStore();

  const firstName = user?.fullName?.split(' ')[0] ?? 'Admin';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ───────────────────────────────────────── */}
        <View style={styles.header}>
          <View>
            <AppText variant="bodyMedium" color={Colors.textSecondary}>
              Admin Panel
            </AppText>
            <AppText variant="h2" color={Colors.textPrimary}>
              {firstName}
            </AppText>
          </View>
          <View style={styles.adminBadge}>
            <Text style={styles.adminBadgeText}>⚙️ Admin</Text>
          </View>
        </View>

        {/* ── Stats Row ─────────────────────────────────────── */}
        <View style={styles.statsRow}>
          <StatCard
            icon="🧑‍💼"
            label="Pending Drivers"
            value="—"
            accentColor={Colors.warning}
          />
          <StatCard
            icon="🚛"
            label="Pending Trucks"
            value="—"
            accentColor={Colors.info}
          />
          <StatCard
            icon="⚠️"
            label="Disputes"
            value="—"
            accentColor={Colors.error}
          />
        </View>

        {/* ── Quick Actions ─────────────────────────────────── */}
        <View style={styles.section}>
          <AppText
            variant="labelLarge"
            color={Colors.textPrimary}
            style={styles.sectionTitle}
          >
            Quick Actions
          </AppText>
          <AppCard padding={Spacing.base}>
            <AppText variant="bodyMedium" color={Colors.textMuted} align="center">
              Driver Approvals · Truck Verifications · Disputes
            </AppText>
            <AppText
              variant="caption"
              color={Colors.textMuted}
              align="center"
              style={{ marginTop: Spacing.xs }}
            >
              Admin actions — Phase 7
            </AppText>
          </AppCard>
        </View>

        {/* ── System Stats ──────────────────────────────────── */}
        <View style={styles.section}>
          <AppText
            variant="labelLarge"
            color={Colors.textPrimary}
            style={styles.sectionTitle}
          >
            System Overview
          </AppText>
          <AppCard padding={Spacing.xl}>
            <AppText variant="bodyMedium" color={Colors.textMuted} align="center">
              Real-time system stats — Phase 7
            </AppText>
          </AppCard>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// ─── Styles ───────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: Spacing['3xl'],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.md,
    ...Shadows.xs,
  },
  adminBadge: {
    backgroundColor: Colors.primaryPale,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  adminBadgeText: {
    ...Typography.labelMedium,
    color: Colors.primary,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    borderTopWidth: 3,
    ...Shadows.sm,
  },
  statIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  statValue: {
    ...Typography.h3,
    marginBottom: 2,
  },
  statLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  section: {
    paddingHorizontal: Spacing.base,
    marginTop: Spacing.base,
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
  },
});
