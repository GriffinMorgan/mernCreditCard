import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { useDashboardData } from '@/context/DashboardDataContext';
import { money } from '@/lib/dashboard';
import {
  COLORS,
  Txt,
  Panel,
  SectionHeader,
} from './Ui';

function Kpi({
  label,
  value,
  valueColor,
  sub,
  subColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
  sub: string;
  subColor?: string;
}) {
  return (
    <View style={styles.kpi}>
      <Txt size={11} weight="600" color={COLORS.muted}>
        {label}
      </Txt>
      <Txt size={20} weight="700" color={valueColor ?? COLORS.text}>
        {value}
      </Txt>
      <Txt size={11} color={subColor ?? COLORS.faint}>
        {sub}
      </Txt>
    </View>
  );
}

function Donut({
  segments,
  total,
}: {
  segments: { category: string; pct: number; color: string }[];
  total: number;
}) {
  const r = 38;
  const circumference = 2 * Math.PI * r;
  let cumulative = 0;
  return (
    <View style={{ width: 150, height: 150, alignSelf: 'center' }}>
      <Svg width={150} height={150} viewBox="0 0 100 100">
        <G rotation="-90" origin="50, 50">
          <Circle cx="50" cy="50" r={r} fill="none" stroke={COLORS.border} strokeWidth={12} />
          {segments.map((seg) => {
            const len = (seg.pct / 100) * circumference;
            const el = (
              <Circle
                key={seg.category}
                cx="50"
                cy="50"
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth={12}
                strokeDasharray={`${len} ${circumference}`}
                strokeDashoffset={-cumulative}
              />
            );
            cumulative += len;
            return el;
          })}
        </G>
      </Svg>
      <View style={styles.donutCenter} pointerEvents="none">
        <Txt size={10} color={COLORS.muted}>
          Total Spend
        </Txt>
        <Txt size={15} weight="700" color={COLORS.text}>
          {money(total, 0)}
        </Txt>
      </View>
    </View>
  );
}

export default function SummarySection() {
  const { cards, cardsPagination, transactions, analytics } = useDashboardData();

  const totalBalance = cards.reduce((sum, c) => sum + Number(c.currentBalance || 0), 0);
  const totalLimit = cards.reduce((sum, c) => sum + Number(c.creditLimit || 0), 0);

  return (
    <View style={{ gap: 16 }}>
      {/* KPI strip */}
      <Panel>
        <View style={styles.kpiGrid}>
          <Kpi
            label="TOTAL BALANCE SPENT"
            value={money(totalBalance)}
            sub={`${cards.length} connected card(s) (${cardsPagination?.total ?? cards.length} total)`}
          />
          <Kpi
            label="AVAILABLE CREDIT"
            value={money(Math.max(0, totalLimit - totalBalance))}
            valueColor={COLORS.success}
            sub={`Credit Limit: ${money(totalLimit, 0)}`}
          />
          <Kpi
            label="TRACKED VOLUME"
            value={money(analytics.totalTrackedSpend)}
            valueColor={COLORS.accent}
            sub={`Across ${transactions.length} transaction(s)`}
          />
          <Kpi
            label="REWARDS EARNED & MISSED"
            value={`+${money(analytics.totalRewardsEarned)}`}
            valueColor={COLORS.success}
            sub={
              analytics.wrongCardFindings.length > 0
                ? `${money(analytics.totalMissedRewardsInWallet)} missed on ${analytics.wrongCardFindings.length} suboptimal swipe(s)`
                : '100% optimal card selection'
            }
            subColor={analytics.wrongCardFindings.length > 0 ? COLORS.danger : COLORS.faint}
          />
        </View>
      </Panel>

      {/* Spending breakdown */}
      <Panel>
        <SectionHeader
          title="Spending Breakdown"
          subtitle="By purchase category"
          right={
            <Txt size={12} mono color={COLORS.accent}>
              {analytics.categorySegments.length} Categories
            </Txt>
          }
        />
        {analytics.categorySegments.length > 0 ? (
          <View style={{ gap: 14 }}>
            <Donut segments={analytics.categorySegments} total={analytics.totalTrackedSpend} />
            <View style={{ gap: 8 }}>
              {analytics.categorySegments.map((seg) => (
                <View key={seg.category} style={styles.legendRow}>
                  <View style={styles.legendLabel}>
                    <View style={[styles.dot, { backgroundColor: seg.color }]} />
                    <Txt size={13} color={COLORS.body}>
                      {seg.category}
                    </Txt>
                  </View>
                  <Txt size={12} mono>
                    {money(seg.amount)} ({seg.pct.toFixed(1)}%)
                  </Txt>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <Txt size={12} color={COLORS.muted} style={{ textAlign: 'center', paddingVertical: 24 }}>
            Log transactions below to generate your category spending circle.
          </Txt>
        )}
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpi: {
    flexBasis: '47%',
    flexGrow: 1,
    gap: 4,
    padding: 12,
    borderRadius: 6,
    backgroundColor: COLORS.inset,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  donutCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  legendLabel: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
});