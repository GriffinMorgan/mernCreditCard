const { describe, it, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const Card = require('../models/Card');
const CardProduct = require('../models/CardProduct');
const { startApp, tokenFor, oid, chain, mock } = require('./helpers');

let app;
before(async () => { app = await startApp(); });
after(() => app.close());
afterEach(() => mock.restoreAll());

const user = () => tokenFor('user');
const validCard = (productId = oid()) => ({
  cardName: 'My Visa', cardProduct: productId, last4: '4242',
  creditLimit: 5000, apr: 19.99, expirationDate: '09/2035',
});

describe('GET /api/cards', () => {
  it('lists your cards with pagination (200)', async () => {
    const pid = oid();
    mock.method(Card, 'find', () => chain([
      { _id: oid(), cardName: 'A', cardProductId: { _id: pid, baseRate: 0.01, categoryRates: { Dining: 0.03 } } },
    ]));
    mock.method(Card, 'countDocuments', async () => 31);

    const res = await app.request('GET', '/api/cards?page=2&limit=10', { token: user() });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].baseRate, 0.01);            // product rates are flattened onto the card
    assert.equal(res.body.data[0].cardProductId, pid);
    assert.deepEqual(res.body.pagination,
      { page: 2, limit: 10, total: 31, totalPages: 4, hasNextPage: true, hasPrevPage: true });
  });

  it('caps the page size at 50', async () => {
    mock.method(Card, 'find', () => chain([]));
    mock.method(Card, 'countDocuments', async () => 0);
    const res = await app.request('GET', '/api/cards?limit=999', { token: user() });
    assert.equal(res.body.pagination.limit, 50);
  });

  it('requires a token (401)', async () => {
    const res = await app.request('GET', '/api/cards');
    assert.equal(res.status, 401);
  });
});

describe('POST /api/cards', () => {
  it('adds a card to the logged-in user (201)', async () => {
    const productId = oid();
    mock.method(CardProduct, 'findById', () => chain({ _id: productId, network: 'Visa' }));
    mock.method(Card, 'exists', () => chain(null));
    let created;
    mock.method(Card, 'create', async (d) => { created = d; return { _id: oid(), ...d, populate: async () => {} }; });

    const res = await app.request('POST', '/api/cards', { token: user(), body: validCard(productId) });

    assert.equal(res.status, 201);
    assert.equal(created.network, 'Visa');                     // taken from the product, not the client
    assert.equal(created.status, 'active');
    assert.equal(created.last4, '4242');
  });

  it('marks an already-expired card as closed', async () => {
    const productId = oid();
    mock.method(CardProduct, 'findById', () => chain({ _id: productId, network: 'Visa' }));
    mock.method(Card, 'exists', () => chain(null));
    let created;
    mock.method(Card, 'create', async (d) => { created = d; return { _id: oid(), ...d, populate: async () => {} }; });
    await app.request('POST', '/api/cards', { token: user(), body: { ...validCard(productId), expirationDate: '01/2020' } });
    assert.equal(created.status, 'closed');
  });

  it('requires the main fields (400)', async () => {
    const res = await app.request('POST', '/api/cards', { token: user(), body: { cardName: 'x' } });
    assert.equal(res.status, 400);
  });

  it('rejects a bad expiration format (400)', async () => {
    const res = await app.request('POST', '/api/cards', { token: user(), body: { ...validCard(), expirationDate: '2035-09' } });
    assert.equal(res.status, 400);
  });

  it('returns 404 for an unknown card product', async () => {
    mock.method(CardProduct, 'findById', () => chain(null));
    mock.method(CardProduct, 'findOne', () => chain(null));
    const res = await app.request('POST', '/api/cards', { token: user(), body: validCard() });
    assert.equal(res.status, 404);
  });

  it('rejects a duplicate card (409)', async () => {
    mock.method(CardProduct, 'findById', () => chain({ _id: oid(), network: 'Visa' }));
    mock.method(Card, 'exists', () => chain({ _id: 1 }));
    const res = await app.request('POST', '/api/cards', { token: user(), body: validCard() });
    assert.equal(res.status, 409);
  });
});

describe('GET /api/cards/products', () => {
  it('lists the available card products (200)', async () => {
    mock.method(CardProduct, 'find', () => chain([{ name: 'Everyday Cash', network: 'Visa', baseRate: 0.01 }]));
    const res = await app.request('GET', '/api/cards/products', { token: user() });
    assert.equal(res.status, 200);
    assert.equal(res.body[0].name, 'Everyday Cash');
  });
});

describe('card product visibility by role', () => {
  it('a company only lists the products it issued', async () => {
    const companyId = oid();
    let filter;
    mock.method(CardProduct, 'find', (f) => { filter = f; return chain([]); });
    await app.request('GET', '/api/cards/products', { token: tokenFor('company', companyId) });
    assert.deepEqual(filter, { issuerId: companyId });
  });

  it('a customer lists every product', async () => {
    let filter;
    mock.method(CardProduct, 'find', (f) => { filter = f; return chain([]); });
    await app.request('GET', '/api/cards/products', { token: user() });
    assert.deepEqual(filter, {});
  });

  it('a new product is stamped with the creating company', async () => {
    const companyId = oid();
    let saved;
    mock.method(CardProduct, 'create', async (d) => { saved = d; return { _id: oid(), ...d }; });
    await app.request('POST', '/api/cards/products', {
      token: tokenFor('company', companyId),
      body: { name: 'Gold', network: 'Visa', baseRate: 0.01 },
    });
    assert.equal(saved.issuerId, companyId);
  });
});

describe('POST /api/cards/products', () => {
  const product = { name: 'Dining Plus', network: 'Visa', baseRate: 0.01, categoryRates: { Dining: 0.05 } };

  it('lets a company create a product (201)', async () => {
    mock.method(CardProduct, 'create', async (d) => ({ _id: oid(), ...d }));
    const res = await app.request('POST', '/api/cards/products', { token: tokenFor('company'), body: product });
    assert.equal(res.status, 201);
    assert.equal(res.body.name, 'Dining Plus');
  });

  it('refuses a normal user (403)', async () => {
    const res = await app.request('POST', '/api/cards/products', { token: user(), body: product });
    assert.equal(res.status, 403);
  });

  it('requires name, network and baseRate (400)', async () => {
    const res = await app.request('POST', '/api/cards/products', { token: tokenFor('company'), body: { name: 'x' } });
    assert.equal(res.status, 400);
  });

  it('rejects a duplicate product name (409)', async () => {
    mock.method(CardProduct, 'create', async () => { throw Object.assign(new Error('dup'), { code: 11000 }); });
    const res = await app.request('POST', '/api/cards/products', { token: tokenFor('company'), body: product });
    assert.equal(res.status, 409);
  });
});

describe('GET /api/cards/:cardId', () => {
  it('returns one of your cards (200)', async () => {
    const id = oid();
    mock.method(Card, 'findOne', () => chain({ _id: id, cardName: 'A', cardProductId: { _id: oid(), baseRate: 0.02 } }));
    const res = await app.request('GET', `/api/cards/${id}`, { token: user() });
    assert.equal(res.status, 200);
    assert.equal(res.body.baseRate, 0.02);
  });

  it("returns 404 for a card that isn't yours or doesn't exist", async () => {
    mock.method(Card, 'findOne', () => chain(null));
    const res = await app.request('GET', `/api/cards/${oid()}`, { token: user() });
    assert.equal(res.status, 404);
  });

  it('rejects a malformed id (400)', async () => {
    const res = await app.request('GET', '/api/cards/not-an-id', { token: user() });
    assert.equal(res.status, 400);
  });
});

describe('DELETE /api/cards/:cardId', () => {
  it('deletes your card (200)', async () => {
    const del = mock.method(Card, 'deleteOne', async () => ({ acknowledged: true, deletedCount: 1 }));
    const res = await app.request('DELETE', `/api/cards/${oid()}`, { token: user() });
    assert.equal(res.status, 200);
    assert.ok(del.mock.calls[0].arguments[0].userId, 'delete is scoped to the logged-in user');
  });

  it('returns 404 when nothing was deleted', async () => {
    mock.method(Card, 'deleteOne', async () => ({ acknowledged: true, deletedCount: 0 }));
    const res = await app.request('DELETE', `/api/cards/${oid()}`, { token: user() });
    assert.equal(res.status, 404);
  });
});
