import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';

const COLORS = {
  bg: '#090E1A',
  panel: '#0F1629',
  inset: '#0B1120',
  border: '#1E2B48',
  accent: '#7E8EF7',
  danger: '#F85C70',
  text: '#FFFFFF',
  body: '#CBD5E1',
  muted: '#94A3B8',
  value: '#E2E8F0',
};

// Statuses where the server rejected the credentials themselves.
const CREDENTIAL_STATUSES = ['400', '401', '403', '404'];

function DetailRow({ label, value, valueColor, mono }: {
  label: string;
  value: string;
  valueColor?: string;
  mono?: boolean;
}) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text
        style={[
          styles.detailValue,
          valueColor ? { color: valueColor } : null,
          mono && styles.mono,
        ]}
        selectable
      >
        {value}
      </Text>
    </View>
  );
}

export default function LoginErrorScreen() {
  const router = useRouter();
  // Sent by login.tsx. The password is never passed.
  const params = useLocalSearchParams<{ username?: string; status?: string; message?: string }>();

  const attemptedUsername = params.username || null;
  const status = params.status || '401';
  const detail =
    params.message || 'Unable to authenticate with the provided username and password.';
  const isCredentialFailure = CREDENTIAL_STATUSES.includes(status);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.panel}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.brand}>SpendSignal</Text>
              <Text style={styles.brandSub}>Authentication Error</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>HTTP {status}</Text>
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={styles.title}>Login Failure</Text>
            <Text style={styles.copy}>
              {isCredentialFailure
                ? 'We could not sign you in. The username or password you entered is incorrect, or the account does not exist.'
                : 'We could not sign you in because the server returned an error. Try again in a moment.'}
            </Text>
          </View>

          <View style={styles.inset}>
            <DetailRow
              label="Status"
              value={`${isCredentialFailure ? 'Generic Login Failure' : 'Server Error'} (${status})`}
              valueColor={COLORS.danger}
              mono
            />
            {attemptedUsername && (
              <DetailRow label="Attempted Username" value={attemptedUsername} mono />
            )}
            <DetailRow label="Server Message" value={detail} />
          </View>

          <View style={{ gap: 10 }}>
            <Pressable
              onPress={() => router.replace('/login')}
              style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.7 }]}
              accessibilityRole="button"
            >
              <Text style={styles.primaryBtnText}>Return to Login Page</Text>
            </Pressable>
            <Pressable
              onPress={() => router.replace('/register')}
              style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.7 }]}
              accessibilityRole="button"
            >
              <Text style={styles.secondaryBtnText}>Register Account</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  panel: {
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: 'rgba(248,92,112,0.5)',
    borderRadius: 8,
    padding: 20,
    gap: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  brand: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  brandSub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: 'rgba(248,92,112,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(248,92,112,0.4)',
  },
  badgeText: {
    fontSize: 12,
    color: COLORS.danger,
    fontFamily: 'monospace',
  },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  copy: { fontSize: 14, lineHeight: 21, color: COLORS.body },

  inset: {
    gap: 12,
    padding: 14,
    borderRadius: 6,
    backgroundColor: COLORS.inset,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailRow: { gap: 2 },
  detailLabel: { fontSize: 12, color: COLORS.muted },
  detailValue: { fontSize: 14, color: COLORS.value, lineHeight: 20 },
  mono: { fontFamily: 'monospace' },

  primaryBtn: {
    minHeight: 50,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
  },
  primaryBtnText: { fontSize: 16, fontWeight: '700', color: COLORS.bg },
  secondaryBtn: {
    minHeight: 50,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  secondaryBtnText: { fontSize: 16, fontWeight: '600', color: COLORS.value },
});