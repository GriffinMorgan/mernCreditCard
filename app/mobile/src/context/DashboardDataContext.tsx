import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useAuth } from '@/context/AuthContext';
import {
  fetchCardProducts,
  fetchUserCards,
  fetchUserTransactions,
  DEFAULT_CARD_PRODUCTS,
} from '@/services/api';
import { computeConsumerAnalytics, type Card, type Transaction } from '@/lib/dashboard';

// Remembers product ids between launches (web used localStorage for this).
const PRODUCT_ID_CACHE_KEY = 'spendsignal_product_ids_production';

type DashboardData = {
  cards: Card[];
  cardsPagination: any;
  transactions: Transaction[];
  mergedCardProducts: any[];
  cardByIdMap: Record<string, Card>;
  analytics: ReturnType<typeof computeConsumerAnalytics>;
  loadingCards: boolean;
  loadingTrans: boolean;
  loadCardProducts: () => Promise<void>;
  loadUserCards: () => Promise<void>;
  loadUserTransactions: () => Promise<void>;
  refreshAll: () => Promise<void>;
};

const DashboardDataContext = createContext<DashboardData | null>(null);

// One copy of the cardholder data, shared by every tab, so a card or transaction added
// on one screen shows up on all the others.
export function DashboardDataProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();

  const [cards, setCards] = useState<Card[]>([]);
  const [cardsPagination, setCardsPagination] = useState<any>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cardProducts, setCardProducts] = useState<any[]>([]);
  const [cachedIds, setCachedIds] = useState<Record<string, string>>({});
  const [loadingCards, setLoadingCards] = useState(false);
  const [loadingTrans, setLoadingTrans] = useState(false);

  // Load the cached product ids once.
  useEffect(() => {
    AsyncStorage.getItem(PRODUCT_ID_CACHE_KEY)
      .then((raw) => {
        if (!raw) return;
        try {
          setCachedIds(JSON.parse(raw));
        } catch {
          // ignore corrupt cache
        }
      })
      .catch(() => {});
  }, []);

  // Merge backend CardProducts, product ids found on the user's cards, cached ids and DEFAULT_CARD_PRODUCTS.
  const { mergedCardProducts, knownIds } = useMemo(() => {
    const idMap: Record<string, string> = { ...cachedIds };

    cards.forEach((c) => {
      const rawProd = c.cardProductId || c.cardProduct;
      const prodId = typeof rawProd === 'object' && rawProd !== null ? rawProd._id : rawProd;
      const prodName = typeof rawProd === 'object' && rawProd?.name ? rawProd.name : c.cardName;
      if (prodId && prodName) idMap[prodName] = String(prodId);
    });

    cardProducts.forEach((p) => {
      if (p?._id && p?.name) idMap[p.name] = String(p._id);
    });

    const merged = DEFAULT_CARD_PRODUCTS.map((def) => {
      const fromApi = cardProducts.find((p) => p.name?.toLowerCase() === def.name.toLowerCase());
      return {
        ...def,
        ...(fromApi || {}),
        _id: fromApi?._id || idMap[def.name] || '',
      } as any;
    });

    return { mergedCardProducts: merged, knownIds: idMap };
  }, [cardProducts, cards, cachedIds]);

  // Save newly discovered ids.
  useEffect(() => {
    if (Object.keys(knownIds).length === 0) return;
    AsyncStorage.setItem(PRODUCT_ID_CACHE_KEY, JSON.stringify(knownIds)).catch(() => {});
  }, [knownIds]);

  const loadCardProducts = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await fetchCardProducts();
      if (Array.isArray(res.data)) setCardProducts(res.data);
    } catch {
      // Fall back gracefully if the endpoint is not available
    }
  }, [isAuthenticated]);

  const loadUserCards = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingCards(true);
    try {
      const res = await fetchUserCards({ page: 1, limit: 50 });
      setCards(res.data?.data || []);
      setCardsPagination(res.data?.pagination || null);
    } catch {
      setCards([]);
    } finally {
      setLoadingCards(false);
    }
  }, [isAuthenticated]);

  const loadUserTransactions = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingTrans(true);
    try {
      const res = await fetchUserTransactions({ page: 1, limit: 50 });
      setTransactions(res.data?.data || []);
    } catch {
      setTransactions([]);
    } finally {
      setLoadingTrans(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      // Signed out: drop the previous user's data so the next login starts clean.
      setCards([]);
      setCardsPagination(null);
      setTransactions([]);
      setCardProducts([]);
      return;
    }
    loadCardProducts();
    loadUserCards();
    loadUserTransactions();
  }, [isAuthenticated, loadCardProducts, loadUserCards, loadUserTransactions]);

  const cardByIdMap = useMemo(() => {
    const map: Record<string, Card> = {};
    cards.forEach((c) => {
      map[c._id] = c;
    });
    return map;
  }, [cards]);

  const analytics = useMemo(
    () => computeConsumerAnalytics(transactions, cards, cardByIdMap),
    [transactions, cards, cardByIdMap]
  );

  const refreshAll = useCallback(async () => {
    await Promise.all([loadCardProducts(), loadUserCards(), loadUserTransactions()]);
  }, [loadCardProducts, loadUserCards, loadUserTransactions]);

  const value = useMemo<DashboardData>(
    () => ({
      cards,
      cardsPagination,
      transactions,
      mergedCardProducts,
      cardByIdMap,
      analytics,
      loadingCards,
      loadingTrans,
      loadCardProducts,
      loadUserCards,
      loadUserTransactions,
      refreshAll,
    }),
    [
      cards,
      cardsPagination,
      transactions,
      mergedCardProducts,
      cardByIdMap,
      analytics,
      loadingCards,
      loadingTrans,
      loadCardProducts,
      loadUserCards,
      loadUserTransactions,
      refreshAll,
    ]
  );

  return <DashboardDataContext.Provider value={value}>{children}</DashboardDataContext.Provider>;
}

export function useDashboardData(): DashboardData {
  const ctx = useContext(DashboardDataContext);
  if (!ctx) {
    throw new Error('useDashboardData must be used inside a DashboardDataProvider');
  }
  return ctx;
}