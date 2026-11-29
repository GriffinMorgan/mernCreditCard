const { describe, it, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const { startApp, tokenFor, oid, chain, mock } = require('./helpers');

let app;
before(async () => { app = await startApp(); });
after(() => app.close());
afterEach(() => mock.restoreAll());

const company = () => tokenFor('company');

// Pulls the issuer filter out of an aggregation pipeline
const issuerMatch = (pipeline) => pipeline.map((s) => s.$match?.['product.issuerId']).find(Boolean);
const admin = () => tokenFor('admin');

describe('GET /api/company/summary', () => {
  it('summarises spend, rewards and best-card usage per window (200)', async () => {
    mock.method(Transaction, 'aggregate', async () => [{
      daySpend: 100.456, dayRewards: 3, dayCount: 2, dayBestCard: 1,
      weekSpend: 500, weekRewards: 20, weekCount: 10, weekBestCard: 10,
      monthSpend: 900, monthRewards: 30, monthCount: 20, monthBestCard: 5,
    }]);
    const res = await app.request('GET', '/api/company/summary', { token: company() });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.day, { totalSpend: 100.46, rewardsPaid: 3, transactions: 2, bestCardUsagePct: 50 });
    assert.equal(res.body.week.bestCardUsagePct, 100);
    assert.equal(res.body.month.bestCardUsagePct, 25);
    assert.ok(res.body.generatedAt);
  });

  it('returns zeros when there are no transactions (200)', async () => {
    mock.method(Transaction, 'aggregate', async () => []);
    const res = await app.request('GET', '/api/company/summary', { token: company() });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.day, { totalSpend: 0, rewardsPaid: 0, transactions: 0, bestCardUsagePct: 0 });
  });

  it('refuses a normal user (403)', async () => {
    const res = await app.request('GET', '/api/company/summary', { token: tokenFor('user') });
    assert.equal(res.status, 403);
  });
});

describe('company data isolation', () => {
  it('summary only counts products issued by the logged-in company', async () => {
    const companyId = oid();
    let pipeline;
    mock.method(Transaction, 'aggregate', async (p) => { pipeline = p; return []; });
    await app.request('GET', '/api/company/summary', { token: tokenFor('company', companyId) });
    assert.equal(String(issuerMatch(pipeline)), companyId);
  });

  it('category analysis only counts products issued by the logged-in company', async () => {
    const companyId = oid();
    let pipeline;
    mock.method(Transaction, 'aggregate', async (p) => { pipeline = p; return []; });
    await app.request('GET', '/api/company/category-analysis', { token: tokenFor('company', companyId) });
    assert.equal(String(issuerMatch(pipeline)), companyId);
  });

  it('two companies get different filters', async () => {
    const seen = [];
    mock.method(Transaction, 'aggregate', async (p) => { seen.push(String(issuerMatch(p))); return []; });
    const a = oid(); const b = oid();
    await app.request('GET', '/api/company/summary', { token: tokenFor('company', a) });
    await app.request('GET', '/api/company/summary', { token: tokenFor('company', b) });
    assert.deepEqual(seen, [a, b]);
  });
});

describe('GET /api/company/category-analysis', () => {
  it('returns every category, with the data filled in (200)', async () => {
    mock.method(Transaction, 'aggregate', async () => [
      { _id: 'Dining', totalSpend: 200, totalRewards: 10, transactions: 4, customers: 2, maximizingCustomers: 1 },
    ]);
    const res = await app.request('GET', '/api/company/category-analysis?window=week', { token: company() });
    assert.equal(res.status, 200);
    assert.equal(res.body.window, 'week');
    assert.equal(res.body.categories.length, 8);
    const dining = res.body.categories.find((c) => c.category === 'Dining');
    assert.equal(dining.avgRewardRate, 0.05);
    assert.equal(dining.pctCustomersMaximizing, 50);
    const gas = res.body.categories.find((c) => c.category === 'Gas');
    assert.equal(gas.totalSpend, 0);
  });

  it('defaults to the month window (200)', async () => {
    mock.method(Transaction, 'aggregate', async () => []);
    const res = await app.request('GET', '/api/company/category-analysis', { token: company() });
    assert.equal(res.body.window, 'month');
  });

  it('rejects an unknown window (400)', async () => {
    const res = await app.request('GET', '/api/company/category-analysis?window=year', { token: company() });
    assert.equal(res.status, 400);
  });

  it('refuses a normal user (403)', async () => {
    const res = await app.request('GET', '/api/company/category-analysis', { token: tokenFor('user') });
    assert.equal(res.status, 403);
  });
});

describe('GET /api/admin', () => {
  it('lists all accounts for an admin (200)', async () => {
    mock.method(User, 'find', () => chain([{ _id: oid(), username: 'alice' }, { _id: oid(), username: 'casey' }]));
    const res = await app.request('GET', '/api/admin', { token: admin() });
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 2);
  });
});

describe('POST /api/admin/createAdmin and /createCompany', () => {
  const account = { username: 'boss', password: 'Strong#Pass1', email: 'boss@example.com' };

  it('creates an admin account, already verified (201)', async () => {
    mock.method(User, 'exists', () => chain(null));
    let saved;
    mock.method(User, 'create', async (d) => { saved = d; return { _id: oid(), username: d.username, role: d.role }; });
    const res = await app.request('POST', '/api/admin/createAdmin', { token: admin(), body: account });
    assert.equal(res.status, 201);
    assert.equal(saved.role, 'admin');
    assert.equal(saved.emailVerified, true);
  });

  it('creates a company account, already verified (201)', async () => {
    mock.method(User, 'exists', () => chain(null));
    let saved;
    mock.method(User, 'create', async (d) => { saved = d; return { _id: oid(), username: d.username, role: d.role }; });
    const res = await app.request('POST', '/api/admin/createCompany', { token: admin(), body: { ...account, companyName: 'Acme' } });
    assert.equal(res.status, 201);
    assert.equal(saved.role, 'company');
    assert.equal(saved.emailVerified, true);
  });

  it('rejects a duplicate username (409)', async () => {
    mock.method(User, 'exists', () => chain({ _id: 1 }));
    const res = await app.request('POST', '/api/admin/createAdmin', { token: admin(), body: account });
    assert.equal(res.status, 409);
  });

  it('rejects a weak password (400)', async () => {
    mock.method(User, 'exists', () => chain(null));
    const res = await app.request('POST', '/api/admin/createCompany', { token: admin(), body: { ...account, password: 'weak' } });
    assert.equal(res.status, 400);
  });

  it('refuses a non-admin (403)', async () => {
    const res = await app.request('POST', '/api/admin/createAdmin', { token: tokenFor('user'), body: account });
    assert.equal(res.status, 403);
  });
});

describe('POST /api/admin/users/:userId/password', () => {
  it("changes a user's password (200)", async () => {
    const doc = { save: mock.fn(async () => {}) };
    mock.method(User, 'findById', () => chain(doc));
    const res = await app.request('POST', `/api/admin/users/${oid()}/password`, { token: admin(), body: { password: 'NewStrong#1' } });
    assert.equal(res.status, 200);
    assert.equal(doc.passwordHash, 'NewStrong#1');             // hashed by the model on save
    assert.equal(doc.save.mock.callCount(), 1);
  });

  it('returns 404 for an unknown user', async () => {
    mock.method(User, 'findById', () => chain(null));
    const res = await app.request('POST', `/api/admin/users/${oid()}/password`, { token: admin(), body: { password: 'NewStrong#1' } });
    assert.equal(res.status, 404);
  });

  it('rejects a weak password (400)', async () => {
    const res = await app.request('POST', `/api/admin/users/${oid()}/password`, { token: admin(), body: { password: 'weak' } });
    assert.equal(res.status, 400);
  });

  it('rejects a malformed id (400)', async () => {
    const res = await app.request('POST', '/api/admin/users/nope/password', { token: admin(), body: { password: 'NewStrong#1' } });
    assert.equal(res.status, 400);
  });
});
