import React, { useEffect, useMemo, useState } from 'react';
import { View, Pressable, Alert, StyleSheet } from 'react-native';

import { useAuth } from '@/context/AuthContext';
import { useDashboardData } from '@/context/DashboardDataContext';
import { fetchCardById, createUserCard, deleteUserCard } from '@/services/api';
import { money, type Card } from '@/lib/dashboard';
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

const CARD_SORTS = [
  { field: 'cardName', label: 'Name' },
  { field: 'network', label: 'Network' },
  { field: 'currentBalance', label: 'Balance' },
  { field: 'creditLimit', label: 'Limit' },
  { field: 'apr', label: 'APR' },
];

export default function CardManagement() {
  const { user } = useAuth();
  const { cards, mergedCardProducts, loadingCards, loadUserCards } = useDashboardData();

  // --- Cards state ---
  const [selectedCardDetail, setSelectedCardDetail] = useState<Card | null>(null);
  const [showAddCard, setShowAddCard] = useState(false);
  const [newCard, setNewCard] = useState({
    cardName: '',
    cardProduct: '',
    last4: '',
    creditLimit: '',
    currentBalance: '',
    apr: '',
    expirationDate: '',
  });
  const [cardError, setCardError] = useState<string | null>(null);
  const [creatingCard, setCreatingCard] = useState(false);
  const [deletingCardId, setDeletingCardId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState('cardName');
  const [sortDir, setSortDir] = useState<Dir>('asc');

  // Auto-select the first card product that has a known id.
  useEffect(() => {
    if (!newCard.cardProduct) {
      const firstWithId = mergedCardProducts.find((p) => p._id);
      if (firstWithId) {
        setNewCard((prev) => ({ ...prev, cardProduct: firstWithId._id }));
      }
    }
  }, [mergedCardProducts, newCard.cardProduct]);

  const handleSort = (field: string) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const filteredAndSortedCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? cards.filter(
          (c) =>
            String(c.cardName || '').toLowerCase().includes(q) ||
            String(c.network || '').toLowerCase().includes(q) ||
            String(c.last4 || '').includes(q)
        )
      : [...cards];

    filtered.sort((a, b) => {
      let valA: any = a[sortField];
      let valB: any = b[sortField];
      if (['currentBalance', 'creditLimit', 'apr'].includes(sortField)) {
        valA = Number(valA || 0);
        valB = Number(valB || 0);
      } else {
        valA = String(valA || '').toLowerCase();
        valB = String(valB || '').toLowerCase();
      }
      if (valA < valB) return sortDir === 'asc' ? -1 : 1;
      if (valA > valB) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return filtered;
  }, [cards, searchQuery, sortField, sortDir]);

  // --- Handlers ---
  const handleInspectCard = async (cardId: string) => {
    try {
      const res = await fetchCardById(cardId);
      setSelectedCardDetail(res.data);
    } catch {
      // ignore
    }
  };

  const handleSelectProductPreset = (prod: any) => {
    setNewCard((prev) => ({ ...prev, cardProduct: prod._id || prev.cardProduct }));
  };

  const handleCreateCard = async () => {
    setCardError(null);
    const product = newCard.cardProduct.trim();
    // If no name is typed, use the selected template's name.
    const name =
      newCard.cardName.trim() ||
      String(mergedCardProducts.find((p) => p._id === product)?.name ?? '');
    const limit = Number(newCard.creditLimit);
    const balance = Number(newCard.currentBalance || 0);
    const apr = Number(newCard.apr);

    if (!name) return setCardError('Card name is required.');
    if (!product)
      return setCardError('Please select a card product template above.');
    if (!/^\d{4}$/.test(newCard.last4.trim())) return setCardError('Last 4 must be exactly 4 digits.');
    if (newCard.creditLimit.trim() === '' || !(limit >= 0))
      return setCardError('Enter a valid credit limit.');
    if (!(balance >= 0)) return setCardError('Enter a valid balance.');
    if (newCard.apr.trim() === '' || !(apr >= 0 && apr <= 100))
      return setCardError('APR must be between 0 and 100.');
    if (!/^(0[1-9]|1[0-2])\/\d{4}$/.test(newCard.expirationDate.trim()))
      return setCardError('Expiration must look like MM/YYYY.');

    setCreatingCard(true);
    try {
      await createUserCard({
        cardName: name,
        cardProduct: product,
        last4: newCard.last4.trim(),
        creditLimit: limit,
        currentBalance: balance,
        apr,
        expirationDate: newCard.expirationDate.trim(),
      });
      // Clear the fields so the placeholders show again next time.
      setNewCard((prev) => ({
        cardName: '',
        cardProduct: prev.cardProduct,
        last4: '',
        creditLimit: '',
        currentBalance: '',
        apr: '',
        expirationDate: '',
      }));
      setShowAddCard(false);
      await loadUserCards();
    } catch (e) {
      setCardError((e as Error).message || 'Failed to create card');
    } finally {
      setCreatingCard(false);
    }
  };

  const doDeleteCard = async (cardId: string) => {
    setCardError(null);
    setDeletingCardId(cardId);
    try {
      await deleteUserCard(cardId);
      if (selectedCardDetail?._id === cardId) setSelectedCardDetail(null);
      await loadUserCards();
    } catch (e) {
      setCardError((e as Error).message || 'Failed to delete card');
    } finally {
      setDeletingCardId(null);
    }
  };

  const confirmDeleteCard = (card: Card) =>
    Alert.alert('Remove card', `Remove ${card.cardName}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => doDeleteCard(card._id) },
    ]);

  return (
    <Panel>
      <SectionHeader
        title="Connected Credit Cards"
        subtitle="Sort, filter by keyword, or tap a card to view details"
      />
      <Input
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Filter cards (name, network, last 4)..."
      />
      <SortBar options={CARD_SORTS} field={sortField} dir={sortDir} onPress={handleSort} />
      <View style={styles.buttonRow}>
        <Button
          small
          variant="secondary"
          label={loadingCards ? 'Loading...' : 'Refresh'}
          onPress={loadUserCards}
        />
        <Button
          small
          label={showAddCard ? 'Close form' : '+ Add Card'}
          onPress={() => setShowAddCard((v) => !v)}
        />
      </View>

      {cardError && !showAddCard && <Banner tone="error">{cardError}</Banner>}

      <FormModal visible={showAddCard} onClose={() => setShowAddCard(false)}>
        <View style={styles.form}>
          <Txt size={12} weight="700" color={COLORS.accent}>
            ADD A CREDIT CARD
          </Txt>
          <Txt size={11} color={COLORS.muted}>
            Select your card product template and enter your card details below.
          </Txt>
          {cardError && <Banner tone="error">{cardError}</Banner>}

          <Txt size={11} color={COLORS.muted}>
            Choose a Card Product Template:
          </Txt>
          <View style={styles.wrap}>
            {mergedCardProducts.map((prod) => (
              <Chip
                key={prod.name}
                label={`${prod.name} · ${prod.network} · ${(prod.baseRate * 100).toFixed(1)}%`}
                selected={!!prod._id && newCard.cardProduct === prod._id}
                onPress={() => handleSelectProductPreset(prod)}
              />
            ))}
          </View>

          <Field label="Card Name" required>
            <Input
              maxLength={50}
              autoCapitalize="words"
              placeholder="Everyday Cash"
              value={newCard.cardName}
              onChangeText={(v) => setNewCard({ ...newCard, cardName: v })}
            />
          </Field>
          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Field label="Last 4" required>
                <Input
                  mono
                  maxLength={4}
                  keyboardType="number-pad"
                  placeholder="8842"
                  value={newCard.last4}
                  onChangeText={(v) => setNewCard({ ...newCard, last4: v })}
                />
              </Field>
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Exp (MM/YYYY)" required>
                <Input
                  mono
                  placeholder="08/2029"
                  maxLength={7}
                  value={newCard.expirationDate}
                  onChangeText={(v) => setNewCard({ ...newCard, expirationDate: v })}
                />
              </Field>
            </View>
          </View>
          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Field label="Limit ($)" required>
                <Input
                  mono
                  keyboardType="decimal-pad"
                  placeholder="5000"
                  value={newCard.creditLimit}
                  onChangeText={(v) => setNewCard({ ...newCard, creditLimit: v })}
                />
              </Field>
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Balance ($)">
                <Input
                  mono
                  keyboardType="decimal-pad"
                  placeholder="0"
                  value={newCard.currentBalance}
                  onChangeText={(v) => setNewCard({ ...newCard, currentBalance: v })}
                />
              </Field>
            </View>
          </View>
          <Field label="APR (%)" required>
            <Input
              mono
              keyboardType="decimal-pad"
              placeholder="19.99"
              value={newCard.apr}
              onChangeText={(v) => setNewCard({ ...newCard, apr: v })}
            />
          </Field>

          {cards.some((c) => (typeof c.cardProductId === 'object' ? c.cardProductId?._id : c.cardProductId)) && (
            <View style={{ gap: 6 }}>
              <Txt size={11} color={COLORS.muted}>
                Quick-fill product from your existing cards:
              </Txt>
              <View style={styles.wrap}>
                {cards.map((c) => {
                  const pid =
                    typeof c.cardProductId === 'object' ? c.cardProductId?._id : c.cardProductId;
                  return pid ? (
                    <Chip
                      key={c._id}
                      label={c.cardName}
                      onPress={() =>
                        setNewCard((prev) => ({
                          ...prev,
                          cardName: c.cardName,
                          cardProduct: String(pid),
                        }))
                      }
                    />
                  ) : null;
                })}
              </View>
            </View>
          )}

          <Button
            label={creatingCard ? 'Saving...' : 'Save Card'}
            onPress={handleCreateCard}
            disabled={creatingCard}
          />
        </View>
      </FormModal>

      {filteredAndSortedCards.length > 0 ? (
        <View style={{ gap: 10 }}>
          {filteredAndSortedCards.map((card) => {
            const available = Number(
              card.availableCredit ?? Number(card.creditLimit) - Number(card.currentBalance)
            );
            const active = !card.status || card.status === 'active';
            return (
              <Pressable
                key={card._id}
                onPress={() => handleInspectCard(card._id)}
                style={({ pressed }) => [styles.item, pressed && { opacity: 0.8 }]}
              >
                <View style={styles.spread}>
                  <Txt size={14} weight="700" color={COLORS.text} style={{ flex: 1 }}>
                    {card.cardName}
                  </Txt>
                  <Badge label={card.status || 'active'} tone={active ? 'good' : 'bad'} />
                </View>
                <Txt size={12} mono color={COLORS.body}>
                  {card.network} · {card.maskedNumber || `•••• ${card.last4}`}
                </Txt>
                <KeyValue
                  label="Current Balance"
                  value={money(card.currentBalance)}
                  color={COLORS.text}
                  mono
                />
                <KeyValue label="Credit Limit" value={money(card.creditLimit, 0)} mono />
                <KeyValue label="Available" value={money(available)} color={COLORS.success} mono />
                <KeyValue
                  label="APR / Exp"
                  value={`${card.apr}% · ${card.expirationDate}`}
                  color={COLORS.muted}
                  mono
                />
                <Button
                  small
                  variant="danger"
                  label={deletingCardId === card._id ? 'Removing...' : 'Remove'}
                  disabled={deletingCardId === card._id}
                  onPress={() => confirmDeleteCard(card)}
                  style={{ alignSelf: 'flex-end' }}
                />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <Txt size={12} color={COLORS.muted} style={{ textAlign: 'center', paddingVertical: 20 }}>
          {searchQuery
            ? `No cards matching "${searchQuery}".`
            : `No credit cards found for @${user?.username}. Tap "+ Add Card" to add one.`}
        </Txt>
      )}

      {selectedCardDetail && (
        <View style={styles.detail}>
          <View style={styles.spread}>
            <Txt size={13} weight="700" color={COLORS.text}>
              {selectedCardDetail.cardName}
            </Txt>
            <Pressable onPress={() => setSelectedCardDetail(null)} hitSlop={10}>
              <Txt size={12} color={COLORS.muted}>
                Close
              </Txt>
            </Pressable>
          </View>
          <KeyValue
            label="Network"
            value={`${selectedCardDetail.network} •••• ${selectedCardDetail.last4}`}
            mono
          />
          <KeyValue
            label="Available Credit"
            value={money(
              selectedCardDetail.availableCredit ??
                Number(selectedCardDetail.creditLimit) - Number(selectedCardDetail.currentBalance)
            )}
            color={COLORS.success}
            mono
          />
          <KeyValue label="APR" value={`${selectedCardDetail.apr}%`} mono />
          <KeyValue label="Expires" value={String(selectedCardDetail.expirationDate)} mono />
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