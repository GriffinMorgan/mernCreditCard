const request = require('supertest');
const {
  startApp, stopApp, clearDb,
  makeUser, makeProduct, makeCard, makeTransaction, bearer,
} = require('./helpers');

let app;
beforeAll(async () => { app = await startApp(); });
afterAll(stopApp);
afterEach(clearDb);

// One customer with one 3x-Dining card and a single $100 Dining purchase.
// The card product is issued by `issuer` (a company user): companies only see
// spending on the products they issued.
async function seedDiningPurchase(issuer) {
  const customer = await makeUser('user');
  const product = await makeProduct({ issuerId: issuer._id }); // 1x base, 3x Dining
  const card = await makeCard(customer.user, product);
  await makeTransaction(customer.user, card, { category: 'Dining', amount: 100, rewardRate: 3 });
}

describe('GET /api/company/summary', () => {
  it('returns day/week/month totals for a company account', async () => {
    const { user, token } = await makeUser('company');
    await seedDiningPurchase(user);

    const res = await request(app)
      .get('/api/company/summary')
      .set('Authorization', bearer(token));
    expect(res.status).toBe(200);
    for (const window of ['day', 'week', 'month']) {
      expect(res.body[window]).toMatchObject({
        totalSpend: 100,
        rewardsPaid: 300,        // 100 * 3
        transactions: 1,
        bestCardUsagePct: 100,   // the customer's only card is the best card
      });
    }
  });

  it("does not include spending on another company's card products", async () => {
    const { user: otherCompany } = await makeUser('company');
    await seedDiningPurchase(otherCompany);
    const { token } = await makeUser('company'); // a different company

    const res = await request(app)
      .get('/api/company/summary')
      .set('Authorization', bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.month.transactions).toBe(0);
    expect(res.body.month.totalSpend).toBe(0);
  });

  it('returns zeros when there are no transactions', async () => {
    const { token } = await makeUser('company');
    const res = await request(app)
      .get('/api/company/summary')
      .set('Authorization', bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.day.totalSpend).toBe(0);
    expect(res.body.month.transactions).toBe(0);
  });

  it('returns 403 for a regular user', async () => {
    const { token } = await makeUser('user');
    const res = await request(app)
      .get('/api/company/summary')
      .set('Authorization', bearer(token));
    expect(res.status).toBe(403);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/company/summary');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/company/category-analysis', () => {
  it('returns per-category figures (defaults to the month window)', async () => {
    const { user, token } = await makeUser('company');
    await seedDiningPurchase(user);

    const res = await request(app)
      .get('/api/company/category-analysis')
      .set('Authorization', bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.window).toBe('month');
    expect(res.body.categories).toHaveLength(8);

    const dining = res.body.categories.find((c) => c.category === 'Dining');
    expect(dining).toMatchObject({
      totalSpend: 100,
      totalRewards: 300,
      avgRewardRate: 3,
      transactions: 1,
      customers: 1,
      pctCustomersMaximizing: 100,
    });
  });

  it('accepts window=day', async () => {
    const { token } = await makeUser('company');
    const res = await request(app)
      .get('/api/company/category-analysis?window=day')
      .set('Authorization', bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.window).toBe('day');
  });

  it('returns 400 for an invalid window', async () => {
    const { token } = await makeUser('company');
    const res = await request(app)
      .get('/api/company/category-analysis?window=year')
      .set('Authorization', bearer(token));
    expect(res.status).toBe(400);
  });

  it('returns 403 for a regular user', async () => {
    const { token } = await makeUser('user');
    const res = await request(app)
      .get('/api/company/category-analysis')
      .set('Authorization', bearer(token));
    expect(res.status).toBe(403);
  });
});