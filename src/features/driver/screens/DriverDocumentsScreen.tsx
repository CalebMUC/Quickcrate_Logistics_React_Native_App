/**
 * DriverDocumentsScreen — Phase 5
 *
 * Shows the driver's uploaded documents from GET /driver/documents.
 * Verification status is displayed for each document.
 * Document upload is Phase 6 (file picker).
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { driverService } from '@api/driverService';
import { DriverDocument } from '@api/types';
import { DriverStackParamList } from '@navigation/types';

type Props = NativeStackScreenProps<DriverStackParamList, 'DriverDocuments'>;

// ─── Doc Row ─────────────────────────────────────────────────

const DocRow: React.FC<{ doc: DriverDocument }> = ({ doc }) => {
  const isVerified   = doc.isVerified;
  const isExpired    = !!doc.expiryDate && new Date(doc.expiryDate) < new Date();
  const statusColor  = isVerified ? Colors.success : isExpired ? Colors.error : Colors.warning;
  const statusLabel  = isVerified ? 'Verified ✓' : isExpired ? 'Expired' : 'Pending Review';

  return (
    <View style={styles.docRow}>
      <View style={[styles.docIcon, { backgroundColor: statusColor + '22' }]}>
        <Text style={{ fontSize: 22 }}>📄</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.docType}>{doc.documentType}</Text>
        <Text style={styles.docFile} numberOfLines={1}>{doc.fileName}</Text>
        <Text style={styles.docDate}>
          Uploaded {new Date(doc.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
          {doc.expiryDate ? ` · Expires ${new Date(doc.expiryDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}` : ''}
        </Text>
      </View>
      <View style={[styles.statusBadge, { backgroundColor: statusColor + '22' }]}>
        <Text style={[styles.statusBadgeText, { color: statusColor }]}>{statusLabel}</Text>
      </View>
    </View>
  );
};

// ─── Main Screen ─────────────────────────────────────────────

export const DriverDocumentsScreen: React.FC<Props> = ({ navigation }) => {
  const [docs, setDocs]         = useState<DriverDocument[]>([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]       = useState('');

  const fetchDocs = useCallback(async () => {
    try {
      const { data } = await driverService.getDocuments();
      setDocs(data ?? []);
      setError('');
    } catch {
      setError('Could not load documents. Pull to retry.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);
  const onRefresh = () => { setRefreshing(true); fetchDocs(); };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>My Documents</Text>
        <View style={{ width: 60 }} />
      </View>

      {loading ? (
        <View style={styles.centered}><ActivityIndicator size="large" color={Colors.primary} /></View>
      ) : (
        <FlatList
          data={docs}
          keyExtractor={d => d.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
          contentContainerStyle={docs.length === 0 ? styles.emptyList : styles.list}
          ItemSeparatorComponent={() => <View style={styles.divider} />}
          ListHeaderComponent={
            error ? (
              <TouchableOpacity style={styles.errorBanner} onPress={onRefresh}>
                <Text style={styles.errorText}>{error}</Text>
              </TouchableOpacity>
            ) : null
          }
          ListFooterComponent={
            <View style={styles.uploadNotice}>
              <Text style={styles.uploadNoticeTitle}>📎 Document Upload — Phase 6</Text>
              <Text style={styles.uploadNoticeText}>
                Upload new documents (driving licence, logbook, PSV badge, etc.) will be enabled in Phase 6 via file picker integration.
              </Text>
            </View>
          }
          renderItem={({ item }) => <DocRow doc={item} />}
          ListEmptyComponent={
            !loading ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>📂</Text>
                <Text style={styles.emptyTitle}>No documents uploaded</Text>
                <Text style={styles.emptySub}>Document upload will be available in Phase 6</Text>
              </View>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
};

// ─── Styles ──────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.surface, paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, ...Shadows.xs },
  backBtn: { ...Typography.bodyMedium, color: Colors.primary, fontWeight: '600', width: 60 },
  topBarTitle: { ...Typography.labelLarge, color: Colors.textPrimary, flex: 1, textAlign: 'center' },

  errorBanner: { backgroundColor: Colors.error + '22', padding: Spacing.md, marginBottom: Spacing.sm, borderRadius: BorderRadius.md },
  errorText: { ...Typography.bodySmall, color: Colors.error, textAlign: 'center' },

  list: { paddingBottom: Spacing['3xl'] },
  emptyList: { flex: 1 },
  divider: { height: 1, backgroundColor: Colors.border },

  docRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, gap: Spacing.md },
  docIcon: { width: 44, height: 44, borderRadius: BorderRadius.md, justifyContent: 'center', alignItems: 'center' },
  docType: { ...Typography.labelMedium, color: Colors.textPrimary, fontWeight: '700' },
  docFile: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  docDate: { ...Typography.caption, color: Colors.textMuted, marginTop: 2 },
  statusBadge: { borderRadius: BorderRadius.full, paddingHorizontal: Spacing.sm, paddingVertical: 3 },
  statusBadgeText: { ...Typography.caption, fontWeight: '700' },

  uploadNotice: { margin: Spacing.base, backgroundColor: Colors.primaryPale, borderRadius: BorderRadius.md, padding: Spacing.md },
  uploadNoticeTitle: { ...Typography.labelMedium, color: Colors.primary, fontWeight: '700', marginBottom: 4 },
  uploadNoticeText: { ...Typography.bodySmall, color: Colors.textSecondary, lineHeight: 18 },

  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 80 },
  emptyIcon: { fontSize: 48, marginBottom: Spacing.base },
  emptyTitle: { ...Typography.h2, color: Colors.textPrimary, marginBottom: Spacing.sm },
  emptySub: { ...Typography.bodyMedium, color: Colors.textMuted, textAlign: 'center' },
});
