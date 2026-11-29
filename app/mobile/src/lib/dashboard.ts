import { DEFAULT_CARD_PRODUCTS, TRANSACTION_CATEGORIES } from '@/services/api';

// API documents are loosely typed; tighten these once your backend schema is settled.
export type Card = Record<string, any> & { _id: string };
export type Transaction = Record<string, any> & { _id: string };
export type Horizon = 'day' | 'week' | 'month';

export const CATEGORY_COLORS: Record<string, string> = {
  Travel: '#7E8EF7',
  Groceries: '#F85C70',
  Dining: '#34D399',
  Gas: '#FBBF24',
  Utilities: '#38BDF8',
  Shopping: '#A78BFA',
  Entertainment: '#F472B6',
  Other: '#94A3B8',
};

/** $1,234.50 (avoids Intl so it behaves the same on every device). */
export function money(value: unknown, digits = 2): string {
  const n = Number(value || 0);
  const [int, dec] = Math.abs(n).toFixed(digits).split('.');
  const withCommas = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${n < 0 ? '-' : ''}$${withCommas}${dec ? `.${dec}` : ''}`;
}

// Reward rate of a product template by card name (or product object) and category.
export function getProductRateForCategory(cardNameOrProduct: any, category: string): number {
  if (!cardNameOrProduct) return 0.01;
  if (typeof cardNameOrProduct === 'object' && cardNameOrProduct.baseRate != null) {
    const catRates = cardNameOrProduct.categoryRates || {};
    return catRates[category] ?? cardNameOrProduct.baseRate;
  }
  const normalized = String(cardNameOrProduct).toLowerCase().trim();
  const match = DEFAULT_CARD_PRODUCTS.find(
    (p) =>
      normalized.includes(p.name.toLowerCase()) || p.name.toLowerCase().includes(normalized)
  );
  if (!match) return 0.01;
  return (match.categoryRates as Record<string, number>)[category] ?? match.baseRate;
}

// --- Cardholder analytics: category breakdown + right-card optimisation ---
export function computeConsumerAnalytics(
  transactions: Transaction[],
  cards: Card[],
  cardByIdMap: Record<string, Card>
) {
  const validTx = transactions.filter((t) => t.status !== 'declined');
  const totalTrackedSpend = validTx.reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const totalRewardsEarned = validTx.reduce((sum, t) => sum + Number(t.rewardsEarned || 0), 0);

  const catTotals: Record<string, number> = {};
  TRANSACTION_CATEGORIES.forEach((cat) => {
    catTotals[cat] = 0;
  });
  validTx.forEach((t) => {
    const cat = t.category || 'Other';
    catTotals[cat] = (catTotals[cat] || 0) + Number(t.amount || 0);
  });

  const categorySegments = Object.entries(catTotals)
    .filter(([, amt]) => amt > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([category, amount]) => ({
      category,
      amount,
      pct: totalTrackedSpend > 0 ? (amount / totalTrackedSpend) * 100 : 0,
      color: CATEGORY_COLORS[category] || '#94A3B8',
    }));

  // Compare each transaction with every active card in the wallet.
  const activeWalletCards = cards.filter((c) => c.status !== 'closed');
  const wrongCardFindings: {
    _id: string;
    merchant: string;
    category: string;
    amount: number;
    usedCardName: string;
    actualRate: number;
    bestCardName: string;
    bestRate: number;
    missed: number;
  }[] = [];
  let totalMissedRewardsInWallet = 0;

  validTx.forEach((t) => {
    const usedCard = cardByIdMap[t.cardId];
    const actualRate = Number(t.rewardRate || 0);
    let bestCard: Card | undefined = usedCard;
    let bestRate = actualRate;

    activeWalletCards.forEach((candidateCard) => {
      const candidateRate = getProductRateForCategory(candidateCard.cardName, t.category);
      if (candidateRate > bestRate + 0.0001) {
        bestRate = candidateRate;
        bestCard = candidateCard;
      }
    });

    if (bestCard && bestRate > actualRate + 0.0001) {
      const potentialReward = Math.round(Number(t.amount) * bestRate * 100) / 100;
      const actualReward = Number(t.rewardsEarned || 0);
      const missed = Math.max(0, Math.round((potentialReward - actualReward) * 100) / 100);
      totalMissedRewardsInWallet += missed;
      wrongCardFindings.push({
        _id: t._id,
        merchant: t.merchant,
        category: t.category,
        amount: Number(t.amount),
        usedCardName: usedCard ? `${usedCard.cardName} (•••• ${usedCard.last4})` : 'Used Card',
        actualRate,
        bestCardName: `${bestCard.cardName} (•••• ${bestCard.last4})`,
        bestRate,
        missed,
      });
    }
  });

  return {
    totalTrackedSpend,
    totalRewardsEarned,
    categorySegments,
    wrongCardFindings,
    totalMissedRewardsInWallet: Math.round(totalMissedRewardsInWallet * 100) / 100,
  };
}

// --- Credit card company analytics ---
// NOTE: the base figures below are the placeholder numbers from the web version.
export function computeCompanyAnalytics(transactions: Transaction[], horizon: Horizon) {
  const liveValid = transactions.filter((t) => t.status !== 'declined');
  const liveTotal = liveValid.reduce((s, t) => s + Number(t.amount || 0), 0);
  const liveRewards = liveValid.reduce((s, t) => s + Number(t.rewardsEarned || 0), 0);

  const basePortfolioMonth = 3218.29 + liveTotal;
  const basePortfolioWeek = Math.round(basePortfolioMonth * 0.27 * 100) / 100;
  const basePortfolioDay = Math.round(basePortfolioMonth * 0.042 * 100) / 100;

  const multiplier = horizon === 'day' ? 0.042 : horizon === 'week' ? 0.27 : 1;

  const categoryRows = [
    { category: 'Travel', monthSpend: 1759.0, avgRate: 0.045, optimalShare: 92, topProduct: 'Platinum (5%) & Travel Rewards (4%)' },
    { category: 'Groceries', monthSpend: 553.69, avgRate: 0.026, optimalShare: 74, topProduct: 'Everyday Cash (3%)' },
    { category: 'Dining', monthSpend: 339.45, avgRate: 0.021, optimalShare: 58, topProduct: 'Dining Plus (5%) & Travel Rewards (3%)' },
    { category: 'Gas', monthSpend: 205.2, avgRate: 0.024, optimalShare: 71, topProduct: 'Everyday Cash (3%)' },
    { category: 'Shopping', monthSpend: 193.08, avgRate: 0.016, optimalShare: 64, topProduct: 'Student Starter (2%) & Flat 2% Cash' },
    { category: 'Utilities', monthSpend: 118.4, avgRate: 0.01, optimalShare: 45, topProduct: 'Flat 2% Cash (2%)' },
    { category: 'Entertainment', monthSpend: 72.96, avgRate: 0.014, optimalShare: 52, topProduct: 'Dining Plus (3%)' },
  ].map((row) => ({
    ...row,
    horizonSpend: Math.round(row.monthSpend * multiplier * 100) / 100,
  }));

  return {
    daySpend: basePortfolioDay,
    weekSpend: basePortfolioWeek,
    monthSpend: basePortfolioMonth,
    totalRewardsPaid: Math.round((89.45 + liveRewards) * multiplier * 100) / 100,
    maximizationRate: 71.4,
    categoryRows,
  };
}