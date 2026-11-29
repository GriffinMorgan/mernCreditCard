import React from 'react';
import { View, StyleSheet } from 'react-native';

import { useAuth } from '@/context/AuthContext';
import { useDashboardData } from '@/context/DashboardDataContext';
import LogoutButton from '@/components/LogoutButton';
import { COLORS, Txt } from '@/components/dashboard/Ui';
import ScreenShell from '@/components/dashboard/ScreenShell';
import SummarySection from '@/components/dashboard/SummarySection';
import CompanyPortal from '@/components/dashboard/CompanyPortal';
import AdminPortal from '@/components/dashboard/AdminPortal';

export default function DashboardScreen() {
  const { user, isAuthenticated } = useAuth();
  const { transactions, mergedCardProducts } = useDashboardData();

  // The login tab handles signed-out users.
  if (!isAuthenticated || !user) return null;

  // Lock the user to their assigned role portal.
  const assignedRole = typeof user.role === 'string' ? user.role : 'user';
  const username = String(user.username ?? '');
  const displayName =
    typeof user.firstName === 'string' && user.firstName
      ? `${user.firstName} ${typeof user.lastName === 'string' ? user.lastName : ''}`.trim()
      : username;

  const portalLabel =
    assignedRole === 'company'
      ? 'Credit Card Company Portal'
      : assignedRole === 'admin'
      ? 'Administration Portal'
      : 'Cardholder Workspace';

  return (
    <ScreenShell>
      {/* Header (locked to the signed-in user's portal) */}
      <View style={styles.header}>
        <View style={{ gap: 2 }}>
          <Txt size={20} weight="700" color={COLORS.text}>
            {displayName}
          </Txt>
          <Txt size={12} mono color={COLORS.muted}>
            @{username}
          </Txt>
          <Txt size={12} color={COLORS.muted}>
            {portalLabel}
          </Txt>
        </View>
        <LogoutButton />
      </View>

      {assignedRole === 'user' && <SummarySection />}

      {assignedRole === 'company' && (
        <CompanyPortal transactions={transactions} mergedCardProducts={mergedCardProducts} />
      )}

      {assignedRole === 'admin' && <AdminPortal />}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
});



/* Og code that was awful and made it look so smooshed and not usable

import React, { useCallback, useState } from 'react';
import { View, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/context/AuthContext';
import { useDashboardData } from '@/hooks/useDashboardData';
import LogoutButton from '@/components/LogoutButton';
import { COLORS, Txt } from '@/components/dashboard/Ui';
import CardHolderPortal from '@/components/dashboard/CardHolderPortal';
import CompanyPortal from '@/components/dashboard/CompanyPortal';
import AdminPortal from '@/components/dashboard/AdminPortal';

export default function DashboardScreen() {
  const { user, isAuthenticated } = useAuth();
  const data = useDashboardData();
  const [refreshing, setRefreshing] = useState(false);

  const { loadCardProducts, loadUserCards, loadUserTransactions } = data;
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadCardProducts(), loadUserCards(), loadUserTransactions()]);
    setRefreshing(false);
  }, [loadCardProducts, loadUserCards, loadUserTransactions]);

  // All hooks are above this line. The login tab handles signed-out users.
  if (!isAuthenticated || !user) return null;

  // Lock the user to their assigned role portal.
  const assignedRole = typeof user.role === 'string' ? user.role : 'user';
  const username = String(user.username ?? '');
  const displayName =
    typeof user.firstName === 'string' && user.firstName
      ? `${user.firstName} ${typeof user.lastName === 'string' ? user.lastName : ''}`.trim()
      : username;

  const portalLabel =
    assignedRole === 'company'
      ? 'Credit Card Company Portal'
      : assignedRole === 'admin'
      ? 'Administration Portal'
      : 'Cardholder Workspace';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
        }
      >
        */
        {/* Header (locked to the signed-in user's portal) */}
/*
        <View style={styles.header}>
          <View style={{ gap: 2 }}>
            <Txt size={20} weight="700" color={COLORS.text}>
              {displayName}
            </Txt>
            <Txt size={12} mono color={COLORS.muted}>
              @{username}
            </Txt>
            <Txt size={12} color={COLORS.muted}>
              {portalLabel}
            </Txt>
          </View>
          <LogoutButton />
        </View>

        {assignedRole === 'user' && (
          <CardHolderPortal
            user={user}
            cards={data.cards}
            cardsPagination={data.cardsPagination}
            transactions={data.transactions}
            mergedCardProducts={data.mergedCardProducts}
            loadingCards={data.loadingCards}
            loadingTrans={data.loadingTrans}
            loadUserCards={data.loadUserCards}
            loadUserTransactions={data.loadUserTransactions}
          />
        )}

        {assignedRole === 'company' && (
          <CompanyPortal
            transactions={data.transactions}
            mergedCardProducts={data.mergedCardProducts}
          />
        )}

        {assignedRole === 'admin' && <AdminPortal />}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 16, gap: 16, paddingBottom: 32 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
});
*/