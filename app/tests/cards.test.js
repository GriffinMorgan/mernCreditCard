const request = require('supertest');
const mongoose = require('mongoose');
const {
  startApp, stopApp, clearDb,
  makeUser, makeProduct, makeCard, bearer,
} = require('./helpers');

let app;
beforeAll(async () => { app = await startApp(); });
afterAll(stopApp);
afterEach(clearDb);

const cardBody = (product, overrides = {}) => ({
  cardName: 'My Everyday Cash',
  cardProduct: String(product._id),
  last4: '5544',
  creditLimit: 5000,
  currentBalance: 0,
  apr: 19.99,
  expirationDate: '12/2035',
  ...overrides,
});

describe('POST /api/cards', () => {
  it('creates a card from a product id (201)', async () => {
    const { token } = await makeUser('user');
    const product = await makeProduct();
    const res = await request(app)
      .post('/api/cards')
      .set('Authorization', bearer(token))
      .send(cardBody(product));
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('_id');
    expect(res.body.last4).toBe('5544');
    expect(res.body.status).toBe('active');
    expect(res.body.network).toBe(product.network);
    expect(res.headers.location).toBe(`/api/cards/${res.body._id}`);
  });

  it('also accepts the product name instead of its id', async () => {
    const { token } = await makeUser('user');
    const product = await makeProduct({ name: 'Sapphire Test' });
    const res = await request(app)
      .post('/api/cards')
      .set('Authorization', bearer(token))
      .send(cardBody(product, { cardProduct: 'sapphire test' }));
    expect(res.status).toBe(201);
  });

  it('returns 400 when required fields are missing', async () => {
    const { token } = await makeUser('user');
    const res = await request(app)
      .post('/api/cards')
      .set('Authorization', bearer(token))
      .send({ cardName: 'Incomplete' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for a bad expiration date format', async () => {
    const { token } = await makeUser('user');
    const product = await makeProduct();
    const res = await request(app)
      .post('/api/cards')
      .set('Authorization', bearer(token))
      .send(cardBody(product, { expirationDate: '2035-12' }));
    expect(res.status).toBe(400);
  });

  it('returns 404 when the card product does not exist', async () => {
    const { token } = await makeUser('user');
    const res = await request(app)
      .post('/api/cards')
      .set('Authorization', bearer(token))
      .send(cardBody({ _id: new mongoose.Types.ObjectId() }));
    expect(res.status).toBe(404);
  });

  it('returns 409 for a duplicate network + last4', async () => {
    const { token } = await makeUser('user');
    const product = await makeProduct();
    const send = () => request(app)
      .post('/api/cards')
      .set('Authorization', bearer(token))
      .send(cardBody(product));
    await send();
    const res = await send();
    expect(res.status).toBe(409);
  });

  it('returns 401 without a token', async () => {
    const product = await makeProduct();
    const res = await request(app).post('/api/cards').send(cardBody(product));
    expect(res.status).toBe(401);
  });
});

describe('POST /api/cards/products', () => {
  const productBody = {
    name: 'Brand New Product', network: 'Mastercard',
    annualFee: 95, baseRate: 1.5, categoryRates: { Dining: 3 },
  };

  it('lets a company account create a card product (201)', async () => {
    const { token } = await makeUser('company');
    const res = await request(app)
      .post('/api/cards/products')
      .set('Authorization', bearer(token))
      .send(productBody);
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Brand New Product');
    expect(res.body.baseRate).toBe(1.5);
  });

  it('returns 403 for a regular user', async () => {
    const { token } = await makeUser('user');
    const res = await request(app)
      .post('/api/cards/products')
      .set('Authorization', bearer(token))
      .send(productBody);
    expect(res.status).toBe(403);
  });

  it('returns 400 when required fields are missing', async () => {
    const { token } = await makeUser('company');
    const res = await request(app)
      .post('/api/cards/products')
      .set('Authorization', bearer(token))
      .send({ name: 'No Network Or Rate' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for an invalid network', async () => {
    const { token } = await makeUser('company');
    const res = await request(app)
      .post('/api/cards/products')
      .set('Authorization', bearer(token))
      .send({ ...productBody, network: 'NotARealNetwork' });
    expect(res.status).toBe(400);
  });

  it('returns 409 for a duplicate product name', async () => {
    const { token } = await makeUser('company');
    const send = () => request(app)
      .post('/api/cards/products')
      .set('Authorization', bearer(token))
      .send(productBody);
    await send();
    const res = await send();
    expect(res.status).toBe(409);
  });
});

describe('GET /api/cards/products', () => {
  it('lists card products for any logged-in user, sorted by name', async () => {
    const { token } = await makeUser('user');
    await makeProduct({ name: 'Zeta Card' });
    await makeProduct({ name: 'Alpha Card' });
    const res = await request(app)
      .get('/api/cards/products')
      .set('Authorization', bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.map((p) => p.name)).toEqual(['Alpha Card', 'Zeta Card']);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/cards/products');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/cards', () => {
  it("returns only the logged-in user's cards with pagination info", async () => {
    const me = await makeUser('user');
    const other = await makeUser('user');
    const product = await makeProduct();
    await makeCard(me.user, product);
    await makeCard(me.user, product);
    await makeCard(other.user, product);

    const res = await request(app)
      .get('/api/cards?page=1&limit=10')
      .set('Authorization', bearer(me.token));
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination).toMatchObject({ page: 1, limit: 10, total: 2, totalPages: 1 });
    // Product rates are flattened onto each card
    expect(res.body.data[0]).toHaveProperty('baseRate', 1);
  });

  it('respects the limit parameter', async () => {
    const me = await makeUser('user');
    const product = await makeProduct();
    await makeCard(me.user, product);
    await makeCard(me.user, product);
    const res = await request(app)
      .get('/api/cards?page=1&limit=1')
      .set('Authorization', bearer(me.token));
    expect(res.body.data).toHaveLength(1);
    expect(res.body.pagination.hasNextPage).toBe(true);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/cards');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/cards/:cardId', () => {
  it('returns the card when it belongs to the user', async () => {
    const me = await makeUser('user');
    const card = await makeCard(me.user, await makeProduct());
    const res = await request(app)
      .get(`/api/cards/${card._id}`)
      .set('Authorization', bearer(me.token));
    expect(res.status).toBe(200);
    expect(res.body._id).toBe(String(card._id));
  });

  it("returns 404 for another user's card", async () => {
    const me = await makeUser('user');
    const other = await makeUser('user');
    const card = await makeCard(other.user, await makeProduct());
    const res = await request(app)
      .get(`/api/cards/${card._id}`)
      .set('Authorization', bearer(me.token));
    expect(res.status).toBe(404);
  });

  it('rejects a malformed card id', async () => {
    const me = await makeUser('user');
    const res = await request(app)
      .get('/api/cards/not-an-id')
      .set('Authorization', bearer(me.token));
    expect([400, 404]).toContain(res.status);
  });
});

describe('DELETE /api/cards/:cardId', () => {
  it('deletes the card (200, deletedCount 1)', async () => {
    const me = await makeUser('user');
    const card = await makeCard(me.user, await makeProduct());
    const res = await request(app)
      .delete(`/api/cards/${card._id}`)
      .set('Authorization', bearer(me.token));
    expect(res.status).toBe(200);
    expect(res.body.deletedCount).toBe(1);

    const again = await request(app)
      .get(`/api/cards/${card._id}`)
      .set('Authorization', bearer(me.token));
    expect(again.status).toBe(404);
  });

  it("returns 404 when deleting another user's card", async () => {
    const me = await makeUser('user');
    const other = await makeUser('user');
    const card = await makeCard(other.user, await makeProduct());
    const res = await request(app)
      .delete(`/api/cards/${card._id}`)
      .set('Authorization', bearer(me.token));
    expect(res.status).toBe(404);
  });
});
