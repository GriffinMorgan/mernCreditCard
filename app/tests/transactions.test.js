const request = require('supertest');
const mongoose = require('mongoose');
const {
  startApp, stopApp, clearDb,
  makeUser, makeProduct, makeCard, makeTransaction, bearer,
} = require('./helpers');

let app;
beforeAll(async () => { app = await startApp(); });
afterAll(stopApp);
afterEach(clearDb);

// A user with one card on the default product (1x base, 3x Dining)
async function userWithCard() {
  const account = await makeUser('user');
  const product = await makeProduct();
  const card = await makeCard(account.user, product);
  return { ...account, product, card };
}

describe('POST /api/transactions', () => {
  it('creates a pending transaction with the right reward rate (201)', async () => {
    const { token, card } = await userWithCard();
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', bearer(token))
      .send({ cardId: String(card._id), merchant: 'Pizza Place', category: 'Dining', amount: 10 });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('pending');
    expect(res.body.rewardRate).toBe(3);      // Dining rate on the product
    expect(res.body.rewardsEarned).toBe(30);  // 10 * 3
    expect(res.headers.location).toBe(`/api/transactions/${res.body._id}`);
  });

  it('falls back to the base rate for other categories and fixes category casing', async () => {
    const { token, card } = await userWithCard();
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', bearer(token))
      .send({ cardId: String(card._id), merchant: 'Store', category: 'groceries', amount: 45.5 });
    expect(res.status).toBe(201);
    expect(res.body.category).toBe('Groceries');
    expect(res.body.rewardRate).toBe(1);
  });

  it('returns 400 when required fields are missing', async () => {
    const { token } = await userWithCard();
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', bearer(token))
      .send({ merchant: 'No card or amount' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for an invalid category', async () => {
    const { token, card } = await userWithCard();
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', bearer(token))
      .send({ cardId: String(card._id), merchant: 'X', category: 'Spaceships', amount: 5 });
    expect(res.status).toBe(400);
  });

  it("returns 404 when using another user's card", async () => {
    const me = await makeUser('user');
    const other = await userWithCard();
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', bearer(me.token))
      .send({ cardId: String(other.card._id), merchant: 'X', category: 'Dining', amount: 5 });
    expect(res.status).toBe(404);
  });

  it('returns 403 for a non-user role', async () => {
    const { token } = await makeUser('company');
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', bearer(token))
      .send({});
    expect(res.status).toBe(403);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).post('/api/transactions').send({});
    expect(res.status).toBe(401);
  });
});

describe('GET /api/transactions', () => {
  it("returns only the user's transactions with pagination info", async () => {
    const mine = await userWithCard();
    const other = await userWithCard();
    await makeTransaction(mine.user, mine.card);
    await makeTransaction(mine.user, mine.card);
    await makeTransaction(other.user, other.card);

    const res = await request(app)
      .get('/api/transactions?page=1&limit=10')
      .set('Authorization', bearer(mine.token));
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination).toMatchObject({ page: 1, limit: 10, total: 2 });
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/transactions');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/transactions/:transId', () => {
  it('returns the transaction when it belongs to the user', async () => {
    const { user, token, card } = await userWithCard();
    const tx = await makeTransaction(user, card);
    const res = await request(app)
      .get(`/api/transactions/${tx._id}`)
      .set('Authorization', bearer(token));
    expect(res.status).toBe(200);
    expect(res.body._id).toBe(String(tx._id));
  });

  it("returns 404 for another user's transaction", async () => {
    const me = await makeUser('user');
    const other = await userWithCard();
    const tx = await makeTransaction(other.user, other.card);
    const res = await request(app)
      .get(`/api/transactions/${tx._id}`)
      .set('Authorization', bearer(me.token));
    expect(res.status).toBe(404);
  });

  it('returns 404 for an id that does not exist', async () => {
    const { token } = await userWithCard();
    const res = await request(app)
      .get(`/api/transactions/${new mongoose.Types.ObjectId()}`)
      .set('Authorization', bearer(token));
    expect(res.status).toBe(404);
  });

  it('rejects a malformed transaction id', async () => {
    const { token } = await userWithCard();
    const res = await request(app)
      .get('/api/transactions/not-an-id')
      .set('Authorization', bearer(token));
    expect([400, 404]).toContain(res.status);
  });
});

describe('GET /api/transactions/analysis', () => {
  it('returns zeros for a user with no transactions', async () => {
    const { token } = await userWithCard();
    const res = await request(app)
      .get('/api/transactions/analysis')
      .set('Authorization', bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.totalSpend).toBe(0);
    expect(res.body.categoryBreakdown).toEqual([]);
    expect(res.body.rightCardAnalysis.missedTransactions).toBe(0);
  });

  it('breaks down spending and finds missed rewards from using the wrong card', async () => {
    const { user, token, card: basicCard } = await userWithCard(); // 1x base, 3x Dining
    // A second, worse card: 1x on everything including Dining
    const plainProduct = await makeProduct({ baseRate: 1, categoryRates: {} });
    const plainCard = await makeCard(user, plainProduct);
    // Dining purchase on the plain card; the first card would have earned 3x
    await makeTransaction(user, plainCard, { category: 'Dining', amount: 100, rewardRate: 1 });

    const res = await request(app)
      .get('/api/transactions/analysis')
      .set('Authorization', bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.totalSpend).toBe(100);
    expect(res.body.categoryBreakdown[0]).toMatchObject({
      category: 'Dining', totalSpend: 100, transactions: 1, percentOfSpend: 100,
    });
    expect(res.body.rightCardAnalysis.missedTransactions).toBe(1);
    expect(res.body.rightCardAnalysis.totalMissedRewards).toBe(200); // 100 * (3 - 1)
    expect(res.body.rightCardAnalysis.transactions[0].betterCard.cardId)
      .toBe(String(basicCard._id));
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/transactions/analysis');
    expect(res.status).toBe(401);
  });
});

describe('DELETE /api/transactions/:transId', () => {
  it('deletes the transaction (200, deletedCount 1)', async () => {
    const { user, token, card } = await userWithCard();
    const tx = await makeTransaction(user, card);
    const res = await request(app)
      .delete(`/api/transactions/${tx._id}`)
      .set('Authorization', bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.deletedCount).toBe(1);

    const again = await request(app)
      .delete(`/api/transactions/${tx._id}`)
      .set('Authorization', bearer(token));
    expect(again.status).toBe(404);
  });

  it("returns 404 when deleting another user's transaction", async () => {
    const me = await makeUser('user');
    const other = await userWithCard();
    const tx = await makeTransaction(other.user, other.card);
    const res = await request(app)
      .delete(`/api/transactions/${tx._id}`)
      .set('Authorization', bearer(me.token));
    expect(res.status).toBe(404);
  });
});
