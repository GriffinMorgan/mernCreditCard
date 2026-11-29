import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';

import { useDashboardData } from '@/context/DashboardDataContext';
import { money } from '@/lib/dashboard';
import {
  COLORS,
  Txt,
  Panel,
  SectionHeader,
  Button,
} from './Ui';

export default function RightCardAnalysis() {
  const { analytics } = useDashboardData();
  const [showAllFindings, setShowAllFindings] = useState(false);

  const visibleFindings = showAllFindings
    ? analytics.wrongCardFindings
    : analytics.wrongCardFindings.slice(0, 4);

  return (
    <Panel>
      <SectionHeader
        title="Right-Card Spend Analysis"
        subtitle="Checks whether you used the highest-earning card in your wallet for each purchase"
        right={
          <Txt size={12} mono color={COLORS.danger}>
            {analytics.wrongCardFindings.length} Flagged
          </Txt>
        }
      />
      {analytics.wrongCardFindings.length > 0 ? (
        <View style={{ gap: 10 }}>
          {visibleFindings.map((item) => (
            <View key={item._id} style={styles.finding}>
              <View style={styles.spread}>
                <Txt size={13} weight="600" color={COLORS.text} style={{ flex: 1 }}>
                  {item.merchant} <Txt size={12} color={COLORS.muted}>({item.category})</Txt>
                </Txt>
                <Txt size={12} mono color={COLORS.danger}>
                  +{money(item.missed)} missed
                </Txt>
              </View>
              <Txt size={12} color={COLORS.muted}>
                Paid <Txt size={12} weight="700">{money(item.amount)}</Txt> with{' '}
                <Txt size={12}>{item.usedCardName}</Txt> at{' '}
                <Txt size={12} mono color={COLORS.danger}>
                  {(item.actualRate * 100).toFixed(1)}%
                </Txt>
                .
              </Txt>
              <Txt size={12} color="#6EE7B7">
                Use <Txt size={12} weight="700" color="#6EE7B7">{item.bestCardName}</Txt> instead
                for{' '}
                <Txt size={12} mono weight="600" color="#6EE7B7">
                  {(item.bestRate * 100).toFixed(1)}%
                </Txt>{' '}
                back!
              </Txt>
            </View>
          ))}
          {analytics.wrongCardFindings.length > 4 && (
            <Button
              small
              variant="secondary"
              label={
                showAllFindings
                  ? 'Show fewer'
                  : `Show all ${analytics.wrongCardFindings.length}`
              }
              onPress={() => setShowAllFindings((v) => !v)}
            />
          )}
        </View>
      ) : (
        <Txt size={12} color={COLORS.success} style={{ textAlign: 'center', paddingVertical: 24 }}>
          Every recorded purchase used the highest-earning card in your wallet!
        </Txt>
      )}
      <View style={styles.insetRow}>
        <Txt size={12} color={COLORS.muted}>
          Potential Extra Wallet Cash Back
        </Txt>
        <Txt size={13} mono weight="700" color={COLORS.danger}>
          +{money(analytics.totalMissedRewardsInWallet)}
        </Txt>
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  finding: {
    gap: 6,
    padding: 12,
    borderRadius: 6,
    backgroundColor: COLORS.inset,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  insetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 6,
    backgroundColor: COLORS.inset,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  spread: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
});