import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, Pressable, Alert, StyleSheet } from 'react-native';

import { useAuth } from '@/context/AuthContext';
import { useDashboardData } from '@/context/DashboardDataContext';
import {
  fetchTransactionById,
  createUserTransaction,
  deleteUserTransaction,
  TRANSACTION_CATEGORIES,
  type TransactionCategory,
} from '@/services/api';
import { money, type Transaction } from '@/lib/dashboard';
import {
  COLORS,
  Txt,
  Panel,
  SectionHeader,
  Banner,
  Button,
  Chip,
  Badge,
  Input,
  Field,
  KeyValue,
} from './Ui';
import { SortBar, type Dir } from './SortBar';
import FormModal from './FormModal';

const TRANS_SORTS = [
  { field: 'transactionDate', label: 'Date' },
  { field: 'merchant', label: 'Merchant' },
  { field: 'category', label: 'Category' },
  { field: 'amount', label: 'Amount' },
  { field: 'rewardRate', label: 'Rate' },
  { field: 'rewardsEarned', label: 'Rewards' },
];

export default function TransactionsSection() {
  const { user } = useAuth();
  const { cards, transactions, cardByIdMap, loadingTrans, loadUserTransactions } = useDashboardData();

  // --- Transactions state ---
  const [selectedTransDetail, setSelectedTransDetail] = useState<Transaction | null>(null);
  const [showAddTrans, setShowAddTrans] = useState(false);
  const [newTrans, setNewTrans] = useState({
    merchant: '',
    category: 'Dining',
    amount: '',
    cardId: '',
  });
  const [transError, setTransError] = useState<string | null>(null);
  const [creatingTrans, setCreatingTrans] = useState(false);
  const [deletingTransId, setDeletingTransId] = useState<string | null>(null);
  const [transSearch, setTransSearch] = useState('');
  const [transCategoryFilter, setTransCategoryFilter] = useState('ALL');
  const [transSortField, setTransSortField] = useState('transactionDate');
  const [transSortDir, setTransSortDir] = useState<Dir>('desc');

  // Default the transaction card to the first card once cards load.
  useEffect(() => {
    if (cards.length > 0 && !newTrans.cardId) {
      setNewTrans((prev) => ({ ...prev, cardId: cards[0]._id }));
    }
  }, [cards, newTrans.cardId]);

  const handleTransSort = (field: string) => {
    if (transSortField === field) setTransSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setTransSortField(field);
      setTransSortDir('desc');
    }
  };

  const filteredAndSortedTransactions = useMemo(() => {
    const q = transSearch.trim().toLowerCase();
    const filtered = transactions.filter((t) => {
      if (transCategoryFilter !== 'ALL' && t.category !== transCategoryFilter) return false;
      if (!q) return true;
      const card = cardByIdMap[t.cardId];
      return (
        String(t.merchant || '').toLowerCase().includes(q) ||
        String(t.category || '').toLowerCase().includes(q) ||
        String(t.status || '').toLowerCase().includes(q) ||
        String(card?.cardName || '').toLowerCase().includes(q)
      );
    });

    filtered.sort((a, b) => {
      let valA: any = a[transSortField];
      let valB: any = b[transSortField];
      if (['amount', 'rewardRate', 'rewardsEarned'].includes(transSortField)) {
        valA = Number(valA || 0);
        valB = Number(valB || 0);
      } else if (transSortField === 'transactionDate') {
        valA = new Date(valA || 0).getTime();
        valB = new Date(valB || 0).getTime();
      } else {
        valA = String(valA || '').toLowerCase();
        valB = String(valB || '').toLowerCase();
      }
      if (valA < valB) return transSortDir === 'asc' ? -1 : 1;
      if (valA > valB) return transSortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return filtered;
  }, [transactions, transSearch, transCategoryFilter, transSortField, transSortDir, cardByIdMap]);

  // --- Handlers ---
  const handleInspectTrans = async (transId: string) => {
    try {
      const res = await fetchTransactionById(transId);
      setSelectedTransDetail(res.data);
    } catch {
      // ignore
    }
  };

  const handleCreateTransaction = async () => {
    setTransError(null);
    const targetCardId = newTrans.cardId || cards[0]?._id;
    const amount = Number(newTrans.amount);
    if (!targetCardId)
      return setTransError('Please add or select a credit card before logging a transaction.');
    if (!newTrans.merchant.trim()) return setTransError('Merchant is required.');
    if (newTrans.amount.trim() === '' || !(amount >= 0.01))
      return setTransError('Enter an amount of at least $0.01.');

    setCreatingTrans(true);
    try {
      await createUserTransaction({
        merchant: newTrans.merchant.trim(),
        category: newTrans.category as TransactionCategory,
        amount,
        cardId: targetCardId,
      });
      setNewTrans((prev) => ({ ...prev, merchant: '', amount: '' }));
      setShowAddTrans(false);
      await loadUserTransactions();
    } catch (e) {
      setTransError((e as Error).message || 'Failed to create transaction');
    } finally {
      setCreatingTrans(false);
    }
  };

  const doDeleteTransaction = async (transId: string) => {
    setTransError(null);
    setDeletingTransId(transId);
    try {
      await deleteUserTransaction(transId);
      if (selectedTransDetail?._id === transId) setSelectedTransDetail(null);
      await loadUserTransactions();
    } catch (e) {
      setTransError((e as Error).message || 'Failed to delete transaction');
    } finally {
      setDeletingTransId(null);
    }
  };

  const confirmDeleteTransaction = (tx: Transaction) =>
    Alert.alert('Remove transaction', `Remove ${tx.merchant}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => doDeleteTransaction(tx._id) },
    ]);

  return (
    <Panel>
      <SectionHeader
        title="Card Transactions & Rewards"
        subtitle="Filter by category or merchant, sort, or log a new purchase"
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip
          label="All"
          selected={transCategoryFilter === 'ALL'}
          onPress={() => setTransCategoryFilter('ALL')}
        />
        {TRANSACTION_CATEGORIES.map((cat) => (
          <Chip
            key={cat}
            label={cat}
            selected={transCategoryFilter === cat}
            onPress={() => setTransCategoryFilter(cat)}
          />
        ))}
      </ScrollView>
      <Input
        value={transSearch}
        onChangeText={setTransSearch}
        placeholder="Search merchant, card..."
      />
      <SortBar
        options={TRANS_SORTS}
        field={transSortField}
        dir={transSortDir}
        onPress={handleTransSort}
      />
      <View style={styles.buttonRow}>
        <Button
          small
          variant="secondary"
          label={loadingTrans ? 'Loading...' : 'Refresh'}
          onPress={loadUserTransactions}
        />
        <Button
          small
          label={showAddTrans ? 'Close form' : '+ Log Transaction'}
          onPress={() => {
            if (!newTrans.cardId && cards[0]?._id) {
              setNewTrans((prev) => ({ ...prev, cardId: cards[0]._id }));
            }
            setShowAddTrans((v) => !v);
          }}
        />
      </View>

      {transError && !showAddTrans && <Banner tone="error">{transError}</Banner>}

      <FormModal visible={showAddTrans} onClose={() => setShowAddTrans(false)}>
        <View style={styles.form}>
          <Txt size={12} weight="700" color={COLORS.accent}>
            LOG NEW PURCHASE
          </Txt>
          <Txt size={11} color={COLORS.muted}>
            Select the card used, merchant, category, and amount. Reward rate and cash back are
            calculated automatically.
          </Txt>
          {transError && <Banner tone="error">{transError}</Banner>}

          <Field label="Credit Card Used" required>
            <View style={styles.wrap}>
              {cards.length === 0 ? (
                <Txt size={12} color={COLORS.muted}>
                  Add a card first.
                </Txt>
              ) : (
                cards.map((c) => (
                  <Chip
                    key={c._id}
                    label={`${c.cardName} •••• ${c.last4}`}
                    selected={newTrans.cardId === c._id}
                    onPress={() => setNewTrans({ ...newTrans, cardId: c._id })}
                  />
                ))
              )}
            </View>
          </Field>
          <Field label="Merchant" required>
            <Input
              maxLength={100}
              autoCapitalize="words"
              placeholder="e.g. Publix, Olive Garden, Shell"
              value={newTrans.merchant}
              onChangeText={(v) => setNewTrans({ ...newTrans, merchant: v })}
            />
          </Field>
          <Field label="Category" required>
            <View style={styles.wrap}>
              {TRANSACTION_CATEGORIES.map((cat) => (
                <Chip
                  key={cat}
                  label={cat}
                  selected={newTrans.category === cat}
                  onPress={() => setNewTrans({ ...newTrans, category: cat })}
                />
              ))}
            </View>
          </Field>
          <Field label="Amount ($)" required>
            <Input
              mono
              keyboardType="decimal-pad"
              placeholder="45.00"
              value={newTrans.amount}
              onChangeText={(v) => setNewTrans({ ...newTrans, amount: v })}
            />
          </Field>
          <Button
            label={creatingTrans ? 'Recording...' : 'Record Transaction'}
            onPress={handleCreateTransaction}
            disabled={creatingTrans}
          />
        </View>
      </FormModal>

      {filteredAndSortedTransactions.length > 0 ? (
        <View style={{ gap: 10 }}>
          {filteredAndSortedTransactions.map((tx) => {
            const cardUsed = cardByIdMap[tx.cardId];
            const dateStr = tx.transactionDate
              ? new Date(tx.transactionDate).toLocaleDateString()
              : '—';
            const tone = tx.status === 'posted' ? 'good' : tx.status === 'pending' ? 'warn' : 'bad';
            return (
              <Pressable
                key={tx._id}
                onPress={() => handleInspectTrans(tx._id)}
                style={({ pressed }) => [styles.item, pressed && { opacity: 0.8 }]}
              >
                <View style={styles.spread}>
                  <Txt size={14} weight="700" color={COLORS.text} style={{ flex: 1 }}>
                    {tx.merchant}
                  </Txt>
                  <Txt size={14} weight="700" mono color={COLORS.text}>
                    {tx.formattedAmount || money(tx.amount)}
                  </Txt>
                </View>
                <View style={styles.badgeRow}>
                  <Badge label={tx.category} tone="info" />
                  <Badge label={tx.status} tone={tone} />
                  <Txt size={11} mono color={COLORS.muted}>
                    {dateStr}
                  </Txt>
                </View>
                <Txt size={12} mono color={COLORS.body}>
                  {cardUsed ? `${cardUsed.cardName} (•••• ${cardUsed.last4})` : 'Connected Card'}
                </Txt>
                <KeyValue
                  label="Rate"
                  value={`${(Number(tx.rewardRate || 0) * 100).toFixed(1)}%`}
                  color={COLORS.accent}
                  mono
                />
                <KeyValue
                  label="Rewards"
                  value={`+${money(tx.rewardsEarned)}`}
                  color={COLORS.success}
                  mono
                />
                <Button
                  small
                  variant="danger"
                  label={deletingTransId === tx._id ? 'Removing...' : 'Remove'}
                  disabled={deletingTransId === tx._id}
                  onPress={() => confirmDeleteTransaction(tx)}
                  style={{ alignSelf: 'flex-end' }}
                />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <Txt size={12} color={COLORS.muted} style={{ textAlign: 'center', paddingVertical: 20 }}>
          {transSearch || transCategoryFilter !== 'ALL'
            ? 'No transactions match your current filter.'
            : `No transactions recorded for @${user?.username}. Tap "+ Log Transaction" to create one.`}
        </Txt>
      )}

      {selectedTransDetail && (
        <View style={styles.detail}>
          <View style={styles.spread}>
            <Txt size={13} weight="700" color={COLORS.text}>
              {selectedTransDetail.merchant}
            </Txt>
            <Pressable onPress={() => setSelectedTransDetail(null)} hitSlop={10}>
              <Txt size={12} color={COLORS.muted}>
                Close
              </Txt>
            </Pressable>
          </View>
          <KeyValue label="Category" value={String(selectedTransDetail.category)} />
          <KeyValue label="Amount" value={money(selectedTransDetail.amount)} mono color={COLORS.text} />
          <KeyValue
            label="Reward Rate"
            value={`${(Number(selectedTransDetail.rewardRate || 0) * 100).toFixed(1)}%`}
            mono
            color={COLORS.accent}
          />
          <KeyValue
            label="Rewards Earned"
            value={`+${money(selectedTransDetail.rewardsEarned)}`}
            mono
            color={COLORS.success}
          />
        </View>
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  spread: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  buttonRow: { flexDirection: 'row', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  twoCol: { flexDirection: 'row', gap: 12 },
  form: {
    gap: 12,
    padding: 14,
    borderRadius: 6,
    backgroundColor: COLORS.inset,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  item: {
    gap: 8,
    padding: 12,
    borderRadius: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detail: {
    gap: 8,
    padding: 12,
    borderRadius: 6,
    backgroundColor: '#070B14',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});