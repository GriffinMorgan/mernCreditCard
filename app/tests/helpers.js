// Shared test setup: an in-memory MongoDB, the Express app, and data factories.
// Your real MongoDB Atlas database is never touched.
// Must be first: config/auth.js throws if JWT_SECRET is missing, and the
// requires further down (middleware/auth) load it as soon as this file runs.
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.NODE_ENV = 'test';

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod;

// Starts the in-memory DB, points the app at it, and returns the Express app.
// MONGODB_URI is set BEFORE requiring the app because server.js connects on load
// (dotenv does not override variables that are already set).
async function startApp() {
  // Pinned: the newest MongoDB (8.2.x) rejects the handshake from older drivers
  mongod = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
  process.env.MONGODB_URI = mongod.getUri();
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

  const app = require('../server'); // adjust if your server file is named differently
  await mongoose.connection.asPromise();
  // Build indexes so unique constraints (username, product name) are enforced
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  return app;
}

async function stopApp() {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
}

// Empties every collection so each test starts clean
async function clearDb() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

// ---- Factories (insert straight into the DB, bypassing the API) ----
const User = require('../models/User');
const Card = require('../models/Card');
const CardProduct = require('../models/CardProduct');
const Transaction = require('../models/Transaction');
const { createToken } = require('../middleware/auth');

const PASSWORD = 'TestPass123!';
let counter = 0;
const next = () => ++counter;

// role: 'user' | 'admin' | 'company'. Returns { user, token, password }.
async function makeUser(role = 'user', overrides = {}) {
  const n = next();
  const user = await User.create({
    username: `${role}${n}`,
    passwordHash: PASSWORD, // hashed by the model's pre-save hook
    email: `${role}${n}@example.com`,
    role,
    emailVerified: true,
    ...overrides,
  });
  return { user, token: createToken(user), password: PASSWORD };
}

// Default product: 1x everywhere, 3x on Dining
async function makeProduct(overrides = {}) {
  return CardProduct.create({
    name: `Product ${next()}`,
    network: 'Visa',
    baseRate: 1,
    categoryRates: { Dining: 3 },
    ...overrides,
  });
}

async function makeCard(user, product, overrides = {}) {
  return Card.create({
    userId: user._id,
    cardName: `Card ${next()}`,
    cardProductId: product._id,
    network: product.network,
    last4: String(1000 + (next() % 9000)),
    creditLimit: 5000,
    apr: 19.99,
    expirationDate: '12/2035',
    ...overrides,
  });
}

async function makeTransaction(user, card, overrides = {}) {
  return Transaction.create({
    cardId: card._id,
    userId: user._id,
    merchant: 'Test Merchant',
    category: 'Dining',
    amount: 100,
    rewardRate: 1,
    status: 'posted', // pending was removed; only posted/declined count toward stats
    ...overrides,
  });
}

const bearer = (token) => `Bearer ${token}`;

module.exports = {
  startApp, stopApp, clearDb,
  makeUser, makeProduct, makeCard, makeTransaction,
  bearer, PASSWORD,
};