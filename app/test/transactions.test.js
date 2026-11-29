const { describe, it, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const Card = require('../models/Card');
const Transaction = require('../models/Transaction');
const { startApp, tokenFor, oid, chain, mock } = require('./helpers');

let app;
before(async () => { app = await startApp(); });
after(() => app.close());
afterEach(() => mock.restoreAll());

const user = () => tokenFor('user');

describe('POST /api/transactions', () => {
  const body = (extra = {}) => ({ merchant: ' Publix ', category: 'groceries', amount: '50.25', cardId: oid(), ...extra });

  it('records a transaction using the card\'s reward rate (201)', async () => {
    mock.method(Card, 'findOne', () => chain({ _id: oid(), cardProductId: { rateFor: (c) => (c === 'Groceries' ? 0.03 : 0.01) } }));
    let created;
    mock.method(Transaction, 'create', async (d) => { created = d; return { _id: oid(), ...d }; });

    const res = await app.request('POST', '/api/transactions', { token: user(), body: body() });

    assert.equal(res.status, 201);
    assert.equal(created.category, 'Groceries');               // casing normalised
    assert.equal(created.merchant, 'Publix');                  // trimmed
    assert.equal(created.amount, 50.25);
    assert.equal(created.rewardRate, 0.03);
    assert.equal(created.status, 'posted');
  });

  it('requires all fields (400)', async () => {
    const res = await app.request('POST', '/api/transactions', { token: user(), body: { merchant: 'x' } });
    assert.equal(res.status, 400);
  });

  it('rejects an unknown category (400)', async () => {
    const res = await app.request('POST', '/api/transactions', { token: user(), body: body({ category: 'Pets' }) });
    assert.equal(res.status, 400);
  });

  it("returns 404 when the card isn't yours", async () => {
    mock.method(Card, 'findOne', () => chain(null));
    const res = await app.request('POST', '/api/transactions', { token: user(), body: body() });
    assert.equal(res.status, 404);
  });
});

describe('GET /api/transactions', () => {
  it('lists your transactions with pagination (200)', async () => {
    mock.method(Transaction, 'find', () => chain([{ _id: oid(), merchant: 'Shell', amount: 40 }]));
    mock.method(Transaction, 'countDocuments', async () => 1);
    const res = await app.request('GET', '/api/transactions', { token: user() });
    assert.equal(res.status, 200);
    assert.equal(res.body.data[0].merchant, 'Shell');
    assert.equal(res.body.pagination.totalPages, 1);
    assert.equal(res.body.pagination.hasNextPage, false);
  });
});

describe('GET /api/transactions/analysis', () => {
  it('breaks spending down by category and finds missed rewards (200)', async () => {
    const everyday = oid(), travel = oid();
    mock.method(Card, 'find', () => chain([
      { _id: everyday, cardName: 'Everyday', network: 'Visa', last4: '1111', status: 'active',
        cardProductId: { baseRate: 0.01, categoryRates: { Groceries: 0.03 } } },
      { _id: travel, cardName: 'Travel', network: 'Mastercard', last4: '2222', status: 'active',
        cardProductId: { baseRate: 0.015, categoryRates: { Dining: 0.03 } } },
    ]));
    mock.method(Transaction, 'find', () => chain([
      // Dining on the 1% card while a 3% card is held: 100 * (0.03 - 0.01) = 2.00 missed
      { _id: oid(), cardId: everyday, merchant: 'Olive Garden', category: 'Dining', amount: 100, transactionDate: new Date(), status: 'posted' },
      // Groceries on the best card for groceries: nothing missed
      { _id: oid(), cardId: everyday, merchant: 'Publix', category: 'Groceries', amount: 50, transactionDate: new Date(), status: 'posted' },
    ]));

    const res = await app.request('GET', '/api/transactions/analysis', { token: user() });

    assert.equal(res.status, 200);
    assert.equal(res.body.totalSpend, 150);
    assert.deepEqual(res.body.categoryBreakdown.map((c) => [c.category, c.totalSpend, c.percentOfSpend]),
      [['Dining', 100, 66.67], ['Groceries', 50, 33.33]]);
    const right = res.body.rightCardAnalysis;
    assert.equal(right.totalTransactions, 2);
    assert.equal(right.missedTransactions, 1);
    assert.equal(right.totalMissedRewards, 2);
    assert.equal(right.transactions[0].merchant, 'Olive Garden');
    assert.equal(right.transactions[0].betterCard.cardName, 'Travel');
  });

  it('handles a user with no transactions (200)', async () => {
    mock.method(Card, 'find', () => chain([]));
    mock.method(Transaction, 'find', () => chain([]));
    const res = await app.request('GET', '/api/transactions/analysis', { token: user() });
    assert.equal(res.status, 200);
    assert.equal(res.body.totalSpend, 0);
    assert.deepEqual(res.body.categoryBreakdown, []);
  });
});

describe('GET /api/transactions/:transId', () => {
  it('returns one of your transactions (200)', async () => {
    const id = oid();
    mock.method(Transaction, 'findOne', () => chain({ _id: id, merchant: 'Shell' }));
    const res = await app.request('GET', `/api/transactions/${id}`, { token: user() });
    assert.equal(res.status, 200);
    assert.equal(res.body.merchant, 'Shell');
  });

  it('returns 404 when not found', async () => {
    mock.method(Transaction, 'findOne', () => chain(null));
    const res = await app.request('GET', `/api/transactions/${oid()}`, { token: user() });
    assert.equal(res.status, 404);
  });

  it('rejects a malformed id (400)', async () => {
    const res = await app.request('GET', '/api/transactions/nope', { token: user() });
    assert.equal(res.status, 400);
  });
});

describe('DELETE /api/transactions/:transId', () => {
  it('deletes your transaction (200)', async () => {
    mock.method(Transaction, 'deleteOne', async () => ({ acknowledged: true, deletedCount: 1 }));
    const res = await app.request('DELETE', `/api/transactions/${oid()}`, { token: user() });
    assert.equal(res.status, 200);
  });

  it('returns 404 when nothing was deleted', async () => {
    mock.method(Transaction, 'deleteOne', async () => ({ acknowledged: true, deletedCount: 0 }));
    const res = await app.request('DELETE', `/api/transactions/${oid()}`, { token: user() });
    assert.equal(res.status, 404);
  });
});
