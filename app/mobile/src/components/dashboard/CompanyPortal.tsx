import React, { useMemo, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';

import { computeCompanyAnalytics, money, type Horizon, type Transaction } from '@/lib/dashboard';
import { COLORS, Txt, Panel, SectionHeader, Chip } from './Ui';

const HORIZONS: { id: Horizon; label: string }[] = [
  { id: 'day', label: 'Daily' },
  { id: 'week', label: 'Weekly' },
  { id: 'month', label: 'Monthly' },
];

function SpendTile({
  label,
  value,
  valueColor,
  sub,
  selected,
  onPress,
}: {
  label: string;
  value: string;
  valueColor: string;
  sub: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[styles.tile, selected && { borderColor: COLORS.accent }]}
    >
      <Txt size={11} weight="600" color={COLORS.muted}>
        {label}
      </Txt>
      <Txt size={20} weight="700" color={valueColor}>
        {value}
      </Txt>
      <Txt size={11} color={COLORS.faint}>
        {sub}
      </Txt>
    </Pressable>
  );
}

export default function CompanyPortal({
  transactions,
  mergedCardProducts,
}: {
  transactions: Transaction[];
  mergedCardProducts: any[];
}) {
  const [horizon, setHorizon] = useState<Horizon>('month');
  const analytics = useMemo(
    () => computeCompanyAnalytics(transactions, horizon),
    [transactions, horizon]
  );

  return (
    <View style={{ gap: 16 }}>
      <Panel>
        <SectionHeader
          title="Credit Card Company Portal"
          subtitle="Customer Spend & Reward Analytics"
        />
        <View style={{ gap: 8 }}>
          <Txt size={12} color={COLORS.muted}>
            Spend Window:
          </Txt>
          <View style={styles.row}>
            {HORIZONS.map((h) => (
              <Chip
                key={h.id}
                label={h.label}
                selected={horizon === h.id}
                onPress={() => setHorizon(h.id)}
              />
            ))}
          </View>
        </View>

        <View style={styles.grid}>
          <SpendTile
            label="TOTAL CUSTOMER SPEND (DAY)"
            value={money(analytics.daySpend)}
            valueColor={COLORS.text}
            sub="24-hour cardholder volume"
            selected={horizon === 'day'}
            onPress={() => setHorizon('day')}
          />
          <SpendTile
            label="TOTAL CUSTOMER SPEND (WEEK)"
            value={money(analytics.weekSpend)}
            valueColor={COLORS.accent}
            sub="7-day cardholder volume"
            selected={horizon === 'week'}
            onPress={() => setHorizon('week')}
          />
          <SpendTile
            label="TOTAL CUSTOMER SPEND (MONTH)"
            value={money(analytics.monthSpend)}
            valueColor={COLORS.success}
            sub="30-day cardholder volume"
            selected={horizon === 'month'}
            onPress={() => setHorizon('month')}
          />
          <SpendTile
            label="REWARD MAXIMIZATION"
            value={`${analytics.maximizationRate}%`}
            valueColor={COLORS.danger}
            sub={`Rewards paid (${horizon}): ${money(analytics.totalRewardsPaid)}`}
          />
        </View>
      </Panel>

      <Panel>
        <SectionHeader
          title={`Spending & Reward Maximization (${horizon.toUpperCase()})`}
          subtitle="Tracks whether cardholders use their highest-multiplier card per category"
        />
        <View style={{ gap: 10 }}>
          {analytics.categoryRows.map((row) => (
            <View key={row.category} style={styles.catRow}>
              <View style={styles.spread}>
                <Txt size={13} weight="600" color={COLORS.text}>
                  {row.category}
                </Txt>
                <Txt size={12} mono>
                  {money(row.horizonSpend)}
                </Txt>
              </View>
              <Txt size={11} color={COLORS.muted}>
                Best Product: {row.topProduct}
              </Txt>
              <View style={styles.bar}>
                <View style={{ width: `${row.optimalShare}%`, backgroundColor: COLORS.accent }} />
                <View
                  style={{
                    width: `${100 - row.optimalShare}%`,
                    backgroundColor: 'rgba(248,92,112,0.7)',
                  }}
                />
              </View>
              <Txt size={11} color={COLORS.accent}>
                {row.optimalShare}% maximizing rewards
              </Txt>
            </View>
          ))}
        </View>
      </Panel>

      <Panel>
        <SectionHeader
          title="Issued Card Products"
          subtitle="Company credit card products available to cardholders"
          right={
            <Txt size={12} mono color={COLORS.accent}>
              {mergedCardProducts.length} Products
            </Txt>
          }
        />
        <View style={{ gap: 10 }}>
          {mergedCardProducts.map((prod) => {
            const rates = Object.entries((prod.categoryRates || {}) as Record<string, number>);
            return (
              <View key={prod.name} style={styles.catRow}>
                <View style={styles.spread}>
                  <Txt size={13} weight="700" color={COLORS.text} style={{ flex: 1 }}>
                    {prod.name}{' '}
                    <Txt size={12} mono color={COLORS.accent}>
                      ({prod.network})
                    </Txt>
                  </Txt>
                  <Txt size={12} mono color={COLORS.success}>
                    ${prod.annualFee}/yr fee
                  </Txt>
                </View>
                <Txt size={11} color={COLORS.body}>
                  Base: <Txt size={11} weight="700">{(prod.baseRate * 100).toFixed(1)}%</Txt>
                  {rates.length > 0
                    ? ' · ' + rates.map(([cat, r]) => `${cat}: ${(r * 100).toFixed(0)}%`).join(' · ')
                    : ''}
                </Txt>
              </View>
            );
          })}
        </View>
        <View style={styles.catRow}>
          <Txt size={12} color={COLORS.body}>
            <Txt size={12} weight="700" color={COLORS.text}>
              Portfolio Insight:{' '}
            </Txt>
            28.6% of customer transactions occur on a 1%–1.5% base rate when the cardholder owns or
            qualifies for a 3%–5% category product.
          </Txt>
        </View>
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    gap: 4,
    padding: 12,
    borderRadius: 6,
    backgroundColor: COLORS.inset,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catRow: {
    gap: 6,
    padding: 12,
    borderRadius: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  spread: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  bar: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: COLORS.bg,
  },
});