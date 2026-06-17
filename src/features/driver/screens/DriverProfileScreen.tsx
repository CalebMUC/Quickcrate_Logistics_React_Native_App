/**
 * DriverProfileScreen — Phase 3
 *
 * Displays the logged-in driver's profile, vehicle info,
 * verification status, and account actions.
 *
 * Sections:
 *   Avatar + Name + Online status + Verification badge
 *   Stats row (rating, completed trips)
 *   Vehicle Info card
 *   Account Info card
 *   Actions (Documents, Add Truck, Help, Logout)
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { useAuthStore } from '@store/authStore';
import { authService } from '@api/authService';
import { driverService } from '@api/driverService';
import { Truck, VerificationStatus, VehicleType } from '@api/types';
import { DriverStackParamList } from '@navigation/types';

type Nav = NativeStackNavigationProp<DriverStackParamList>;

// ─── Helpers ─────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  VerificationStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  Verified:    { label: 'Verified',     bg: Colors.successLight, text: Colors.success, dot: Colors.success      },
  Pending:     { label: 'Pending',      bg: Colors.warningLight, text: Colors.warning, dot: Colors.warning      },
  UnderReview: { label: 'Under Review', bg: Colors.infoLight,    text: Colors.info,    dot: Colors.info         },
  Rejected:    { label: 'Rejected',     bg: Colors.errorLight,   text: Colors.error,   dot: Colors.error        },
};

const VEHICLE_LABELS: Record<VehicleType, string> = {
  PickupTruck: 'Pickup Truck 🛻',
  MediumTruck: 'Medium Truck 🚛',
  LargeRig:    'Large Rig 🚚',
  Trailer:     'Trailer 🚜',
};

// ─── Sub-Components ──────────────────────────────────────────

interface InfoRowProps {
  label: string;
  value: string;
}
const InfoRow: React.FC<InfoRowProps> = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue} numberOfLines={1}>{value}</Text>
  </View>
);

interface StatBoxProps {
  label: string;
  value: string;
  accent: string;
}
const StatBox: React.FC<StatBoxProps> = ({ label, value, accent }) => (
  <View style={[styles.statBox, { borderTopColor: accent }]}>
    <Text style={[styles.statValue, { color: accent }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

interface ActionRowProps {
  icon: string;
  label: string;
  sublabel?: string;
  onPress: () => void;
  destructive?: boolean;
}
const ActionRow: React.FC<ActionRowProps> = ({ icon, label, sublabel, onPress, destructive }) => (
  <TouchableOpacity style={styles.actionRow} onPress={onPress} activeOpacity={0.7}>
    <View style={[styles.actionIcon, destructive && styles.actionIconDestructive]}>
      <Text style={styles.actionIconText}>{icon}</Text>
    </View>
    <View style={styles.actionTextCol}>
      <Text style={[styles.actionLabel, destructive && styles.actionLabelDestructive]}>
        {label}
      </Text>
      {sublabel ? (
        <Text style={styles.actionSublabel}>{sublabel}</Text>
      ) : null}
    </View>
    {!destructive && <Text style={styles.chevron}>›</Text>}
  </TouchableOpacity>
);

// ─── Verification Banner ────────────────────────────────────

interface VerificationBannerProps {
  status: VerificationStatus;
}
const VerificationBanner: React.FC<VerificationBannerProps> = ({ status }) => {
  if (status === 'Verified') return null;

  const messages: Record<Exclude<VerificationStatus, 'Verified'>, string> = {
    Pending:     'Your account is pending review. Upload your documents to get started.',
    UnderReview: 'Your documents are under review. We\'ll notify you within 24–48 hours.',
    Rejected:    'Your verification was rejected. Please re-upload your documents.',
  };

  const colors: Record<Exclude<VerificationStatus, 'Verified'>, string> = {
    Pending:     Colors.warning,
    UnderReview: Colors.info,
    Rejected:    Colors.error,
  };

  return (
    <View style={[styles.banner, { borderLeftColor: colors[status] }]}>
      <Text style={[styles.bannerText, { color: colors[status] }]}>
        {messages[status]}
      </Text>
    </View>
  );
};

// ─── Main Screen ─────────────────────────────────────────────

export const DriverProfileScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { user, logout, updateUser } = useAuthStore();
  const [refreshing, setRefreshing] = useState(false);
  const [trucks, setTrucks] = useState<Truck[]>([]);

  const avatarLetter = user?.fullName?.charAt(0).toUpperCase() ?? 'D';
  const statusCfg = STATUS_CONFIG[user?.verificationStatus ?? 'Pending'];
  const isVerified = user?.verificationStatus === 'Verified';

  const loadTrucks = useCallback(async () => {
    try {
      const { data } = await driverService.getTrucks();
      setTrucks(data.trucks ?? []);
    } catch {
      // silently ignore
    }
  }, []);

  useEffect(() => {
    loadTrucks();
  }, [loadTrucks]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const [meRes] = await Promise.all([
        authService.getMe(),
        loadTrucks(),
      ]);
      updateUser(meRes.data);
    } catch {
      // silently ignore — cached data stays
    } finally {
      setRefreshing(false);
    }
  }, [updateUser, loadTrucks]);

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  const ratingDisplay =
    user?.averageRating && user.averageRating > 0
      ? `${user.averageRating.toFixed(1)} ★`
      : '—';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      >
        {/* ── Header ─────────────────────────────────────── */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
        </View>

        {/* ── Verification Banner ────────────────────────── */}
        <VerificationBanner status={user?.verificationStatus ?? 'Pending'} />

        {/* ── Avatar + Identity ──────────────────────────── */}
        <View style={styles.heroCard}>
          <View style={styles.avatarWrapper}>
            <View style={styles.avatar}>
              <Text style={styles.avatarLetter}>{avatarLetter}</Text>
            </View>
            {/* Online dot */}
            <View style={[
              styles.onlineDot,
              { backgroundColor: isVerified ? Colors.success : Colors.textMuted },
            ]} />
          </View>

          <Text style={styles.heroName}>{user?.fullName ?? '—'}</Text>
          <Text style={styles.heroRole}>Driver Account</Text>

          {/* Verification badge */}
          <View style={[styles.badge, { backgroundColor: statusCfg.bg }]}>
            <View style={[styles.badgeDot, { backgroundColor: statusCfg.dot }]} />
            <Text style={[styles.badgeText, { color: statusCfg.text }]}>
              {statusCfg.label}
            </Text>
          </View>
        </View>

        {/* ── Stats Row ─────────────────────────────────── */}
        <View style={styles.statsRow}>
          <StatBox label="Rating" value={ratingDisplay} accent={Colors.accent} />
          <View style={styles.statDivider} />
          <StatBox label="Completed Trips" value={String(user?.completedJobs ?? 0)} accent={Colors.primary} />
          <View style={styles.statDivider} />
          <StatBox
            label="Status"
            value={isVerified ? 'Active' : 'Inactive'}
            accent={isVerified ? Colors.success : Colors.warning}
          />
        </View>

        {/* ── Vehicle Info ──────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Vehicle Information</Text>
          {trucks.length > 0 ? (
            trucks.map((truck, index) => (
              <View key={truck.id}>
                {index > 0 && <View style={[styles.rowDivider, styles.truckDivider]} />}
                <View style={styles.truckHeader}>
                  <Text style={styles.truckTitle}>
                    {VEHICLE_LABELS[truck.vehicleType] ?? truck.vehicleType}
                  </Text>
                  <View style={[
                    styles.truckBadge,
                    { backgroundColor: truck.isVerified ? Colors.successLight : Colors.warningLight },
                  ]}>
                    <Text style={[
                      styles.truckBadgeText,
                      { color: truck.isVerified ? Colors.success : Colors.warning },
                    ]}>
                      {truck.isVerified ? 'Verified' : 'Pending'}
                    </Text>
                  </View>
                </View>
                <InfoRow label="Plate Number" value={truck.plateNumber} />
                <View style={styles.rowDivider} />
                <InfoRow label="Make / Model" value={`${truck.make} ${truck.model} (${truck.year})`} />
                <View style={styles.rowDivider} />
                <InfoRow label="Capacity" value={`${truck.capacityTons} tons`} />
                {truck.color ? (
                  <>
                    <View style={styles.rowDivider} />
                    <InfoRow label="Color" value={truck.color} />
                  </>
                ) : null}
                {truck.insuranceCompany ? (
                  <>
                    <View style={styles.rowDivider} />
                    <InfoRow label="Insurance" value={truck.insuranceCompany} />
                  </>
                ) : null}
              </View>
            ))
          ) : user?.vehicleType ? (
            <>
              <InfoRow
                label="Vehicle Type"
                value={VEHICLE_LABELS[user.vehicleType] ?? user.vehicleType}
              />
              {user.vehicleRegistration ? (
                <>
                  <View style={styles.rowDivider} />
                  <InfoRow label="Registration" value={user.vehicleRegistration} />
                </>
              ) : null}
              {user.vehicleCapacityTons ? (
                <>
                  <View style={styles.rowDivider} />
                  <InfoRow label="Capacity" value={`${user.vehicleCapacityTons} tons`} />
                </>
              ) : null}
            </>
          ) : (
            <Text style={styles.emptyText}>No vehicle registered yet.</Text>
          )}
        </View>

        {/* ── Account Info ──────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Account Information</Text>
          <InfoRow label="Phone" value={user?.phoneNumber ?? '—'} />
          <View style={styles.rowDivider} />
          <InfoRow label="Email" value={user?.email ?? '—'} />
          <View style={styles.rowDivider} />
          <InfoRow
            label="Phone Verified"
            value={user?.isPhoneVerified ? '✓ Verified' : '✗ Not verified'}
          />
          {user?.nationalIdNumber ? (
            <>
              <View style={styles.rowDivider} />
              <InfoRow label="National ID" value={`****${user.nationalIdNumber.slice(-4)}`} />
            </>
          ) : null}
          {user?.drivingLicenseNumber ? (
            <>
              <View style={styles.rowDivider} />
              <InfoRow label="License No." value={`****${user.drivingLicenseNumber.slice(-4)}`} />
            </>
          ) : null}
          {user?.currentCity ? (
            <>
              <View style={styles.rowDivider} />
              <InfoRow label="City" value={user.currentCity} />
            </>
          ) : null}
          {user?.createdAt ? (
            <>
              <View style={styles.rowDivider} />
              <InfoRow
                label="Member Since"
                value={new Date(user.createdAt).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              />
            </>
          ) : null}
        </View>

        {/* ── Quick Actions ─────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Driver Tools</Text>
          <ActionRow
            icon="📄"
            label="My Documents"
            sublabel="Upload or view verification documents"
            onPress={() => navigation.navigate('DriverDocuments')}
          />
          <View style={styles.rowDivider} />
          <ActionRow
            icon="🚛"
            label="Add / Manage Trucks"
            sublabel="Register a new vehicle"
            onPress={() => navigation.navigate('AddTruck')}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Account</Text>
          <ActionRow icon="✏️" label="Edit Profile" onPress={() => {}} />
          <View style={styles.rowDivider} />
          <ActionRow icon="🔒" label="Change Password" onPress={() => {}} />
          <View style={styles.rowDivider} />
          <ActionRow icon="❓" label="Help & Support" onPress={() => {}} />
          <View style={styles.rowDivider} />
          <ActionRow icon="📋" label="Terms & Privacy" onPress={() => {}} />
        </View>

        <View style={styles.card}>
          <ActionRow
            icon="🚪"
            label="Sign Out"
            onPress={handleLogout}
            destructive
          />
        </View>

        <Text style={styles.versionText}>Quickcrate Express © 2026</Text>
      </ScrollView>
    </SafeAreaView>
  );
};

// ─── Styles ──────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { paddingBottom: 48 },

  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  headerTitle: { ...Typography.h2, color: Colors.textPrimary },

  banner: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
    backgroundColor: Colors.warningLight,
    borderLeftWidth: 4,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
  },
  bannerText: { ...Typography.bodySmall, lineHeight: 20 },

  heroCard: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    ...Shadows.card,
  },
  avatarWrapper: { marginBottom: Spacing.md, position: 'relative' },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLetter: { ...Typography.h1, color: Colors.white, fontSize: 32 },
  onlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  heroName: { ...Typography.h2, color: Colors.textPrimary, marginBottom: 4 },
  heroRole: { ...Typography.bodySmall, color: Colors.textSecondary, marginBottom: Spacing.md },

  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: 100,
  },
  badgeDot: { width: 7, height: 7, borderRadius: 4, marginRight: 6 },
  badgeText: { fontWeight: '600', fontSize: 12 },

  statsRow: {
    flexDirection: 'row',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    ...Shadows.card,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    borderTopWidth: 3,
    paddingTop: Spacing.sm,
    marginHorizontal: Spacing.sm,
    borderRadius: 2,
  },
  statValue: { fontSize: 20, fontWeight: '700', marginBottom: 2 },
  statLabel: { ...Typography.caption, color: Colors.textSecondary, textAlign: 'center', fontSize: 11 },
  statDivider: { width: 1, backgroundColor: Colors.border },

  card: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    ...Shadows.card,
  },
  cardTitle: {
    ...Typography.labelMedium,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontSize: 11,
    marginBottom: Spacing.md,
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  infoLabel: { ...Typography.bodyMedium, color: Colors.textSecondary, flex: 1 },
  infoValue: { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '500', flex: 2, textAlign: 'right' },

  rowDivider: { height: 1, backgroundColor: Colors.borderLight },
  truckDivider: { marginVertical: Spacing.md },

  truckHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  truckTitle: { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '700', flex: 1 },
  truckBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: 100,
    marginLeft: Spacing.sm,
  },
  truckBadgeText: { fontSize: 11, fontWeight: '600' },

  emptyText: {
    ...Typography.bodyMedium,
    color: Colors.textMuted,
    fontStyle: 'italic',
    paddingVertical: Spacing.sm,
  },

  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primaryPale,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  actionIconDestructive: { backgroundColor: Colors.errorLight },
  actionIconText: { fontSize: 16 },
  actionTextCol: { flex: 1 },
  actionLabel: { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '500' },
  actionLabelDestructive: { color: Colors.error },
  actionSublabel: { ...Typography.caption, color: Colors.textMuted, marginTop: 2 },
  chevron: { fontSize: 20, color: Colors.textMuted },

  versionText: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
});
