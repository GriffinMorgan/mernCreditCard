// DEMO DATA for the company portal: four card issuers (Chase, Amex, Discover, Bank of America),
// each with its own card products, plus 16 customers who hold cards from a mix of issuers and
// have ~30 days of spending.
//
// ADDITIVE: unlike CreditCard.js this does NOT drop anything. It is safe to run on the live database,
// and safe to run again (it first removes its own earlier demo data, found by the email domain
// @issuer-demo.example, then re-creates it with dates relative to today).
//
// Run:  mongosh "<your MONGO_URI>" --file app/databaseSchema/DemoIssuers.js
//   (it uses the "creditcardapp" database, same as CreditCard.js; change DB_NAME if yours differs)
//
// Company logins (password CompanyDemo#2026):   chase   amex   discover   boa
// Customer logins (password CustomerDemo#2026): demo01 ... demo16

const DB_NAME = "creditcardapp";
const appDb = db.getSiblingDB(DB_NAME);

const DEMO_DOMAIN = "@issuer-demo.example";
const COMPANY_HASH  = "$2b$12$6zDyfKBlRwG9nTaDVS1ivON/OvkxWLJuaa0RB6hjl5aC.4fGHqBXi"; // CompanyDemo#2026
const CUSTOMER_HASH = "$2b$12$dG4c59EhdoiqWGOfAu/z1OsQKjXxFQUqp0Po0jGQic0jcgIW7eNmS"; // CustomerDemo#2026

// ---------- 1. Remove an earlier run of this script ----------
const oldUsers = appDb.users.find({ email: { $regex: DEMO_DOMAIN.replace(".", "\\.") + "$" } }, { _id: 1 }).toArray().map(u => u._id);
const oldCompanies = oldUsers; // company users are covered by the same email domain
const oldProducts = appDb.cardProducts.find({ issuerId: { $in: oldCompanies } }, { _id: 1 }).toArray().map(p => p._id);
const oldCards = appDb.cards.find({ $or: [{ userId: { $in: oldUsers } }, { cardProductId: { $in: oldProducts } }] }, { _id: 1 }).toArray().map(c => c._id);
appDb.transactions.deleteMany({ $or: [{ userId: { $in: oldUsers } }, { cardId: { $in: oldCards } }] });
appDb.cards.deleteMany({ _id: { $in: oldCards } });
appDb.cardProducts.deleteMany({ _id: { $in: oldProducts } });
appDb.users.deleteMany({ _id: { $in: oldUsers } });

// ---------- 2. Deterministic "random" so every run gives the same shape of data ----------
let seed = 20261129;
const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const pick = arr => arr[Math.floor(rand() * arr.length)];
const between = (lo, hi) => lo + rand() * (hi - lo);
const round2 = n => Math.round(n * 100) / 100;

// ---------- 3. Companies and their products ----------
// Rates are decimals (0.03 = 3% back); a category not listed earns baseRate.
const issuers = [
  { username: "chase", first: "Chase", last: "Cards", company: "JPMorgan Chase", products: [
    { name: "Chase Freedom Unlimited", network: "Visa",       annualFee: 0,   baseRate: 0.015, categoryRates: { Dining: 0.03, Groceries: 0.03 } },
    { name: "Chase Sapphire Preferred", network: "Visa",      annualFee: 95,  baseRate: 0.01,  categoryRates: { Travel: 0.05, Dining: 0.03, Entertainment: 0.03 } },
    { name: "Chase Freedom Flex",       network: "Mastercard", annualFee: 0,  baseRate: 0.01,  categoryRates: { Dining: 0.03, Groceries: 0.05 } }
  ]},
  { username: "amex", first: "American", last: "Express", company: "American Express", products: [
    { name: "Amex Gold Card",           network: "Amex", annualFee: 250, baseRate: 0.01, categoryRates: { Dining: 0.04, Groceries: 0.04, Travel: 0.03 } },
    { name: "Amex Blue Cash Preferred", network: "Amex", annualFee: 95,  baseRate: 0.01, categoryRates: { Groceries: 0.06, Gas: 0.03, Entertainment: 0.06 } },
    { name: "Amex Green Card",          network: "Amex", annualFee: 150, baseRate: 0.01, categoryRates: { Travel: 0.03, Dining: 0.03 } }
  ]},
  { username: "discover", first: "Discover", last: "Financial", company: "Discover Financial", products: [
    { name: "Discover it Cash Back",    network: "Discover", annualFee: 0, baseRate: 0.01,  categoryRates: { Gas: 0.05, Groceries: 0.05 } },
    { name: "Discover it Miles",        network: "Discover", annualFee: 0, baseRate: 0.015, categoryRates: {} },
    { name: "Discover it Chrome",       network: "Discover", annualFee: 0, baseRate: 0.01,  categoryRates: { Gas: 0.02, Dining: 0.02 } }
  ]},
  { username: "boa", first: "Bank of", last: "America", company: "Bank of America", products: [
    { name: "BofA Customized Cash Rewards", network: "Visa", annualFee: 0,  baseRate: 0.01,  categoryRates: { Gas: 0.03, Groceries: 0.02, Utilities: 0.02 } },
    { name: "BofA Travel Rewards",          network: "Visa", annualFee: 0,  baseRate: 0.015, categoryRates: {} },
    { name: "BofA Premium Rewards",         network: "Visa", annualFee: 95, baseRate: 0.015, categoryRates: { Travel: 0.02, Dining: 0.02 } }
  ]}
];

const allProducts = []; // { id, name, network, baseRate, rates, annualFee }
issuers.forEach((c, i) => {
  const userId = appDb.users.insertOne({
    firstName: c.first, lastName: c.last, username: c.username, email: c.username + DEMO_DOMAIN,
    phone: "800-555-01" + String(10 + i), role: "company", emailVerified: true,
    passwordHash: COMPANY_HASH, passwordUpdatedAt: new Date(), lastLoginAt: null, createdAt: new Date()
  }).insertedId;
  c.userId = userId;
  c.products.forEach(p => {
    const id = appDb.cardProducts.insertOne({
      name: p.name, network: p.network, annualFee: p.annualFee, baseRate: p.baseRate,
      categoryRates: p.categoryRates, issuerId: userId, createdAt: new Date()
    }).insertedId;
    allProducts.push({ id, name: p.name, network: p.network, annualFee: p.annualFee, baseRate: p.baseRate, rates: p.categoryRates });
  });
});

const rateFor = (prod, category) => prod.rates[category] !== undefined ? prod.rates[category] : prod.baseRate;

// ---------- 4. Customers and their cards ----------
const firstNames = ["Maya", "Liam", "Sofia", "Noah", "Ava", "Ethan", "Isabella", "Lucas", "Mia", "Mason", "Harper", "Logan", "Amelia", "Jacob", "Ella", "Owen"];
const lastNames  = ["Patel", "Johnson", "Garcia", "Kim", "Nguyen", "Brown", "Lopez", "Davis", "Martin", "Wilson", "Lee", "Clark", "Young", "Hall", "Allen", "Scott"];

const customers = [];
for (let i = 0; i < 16; i++) {
  const n = String(i + 1).padStart(2, "0");
  const userId = appDb.users.insertOne({
    firstName: firstNames[i], lastName: lastNames[i], username: "demo" + n, email: "demo" + n + DEMO_DOMAIN,
    phone: "407-555-02" + n, role: "user", emailVerified: true,
    passwordHash: CUSTOMER_HASH, passwordUpdatedAt: new Date(), lastLoginAt: null, createdAt: new Date()
  }).insertedId;

  // 1-3 cards from different products (so some customers hold cards from several issuers)
  const owned = [];
  const count = 1 + Math.floor(rand() * 3);
  while (owned.length < count) {
    const prod = pick(allProducts);
    if (!owned.some(o => o.prod === prod)) owned.push({ prod });
  }
  owned.forEach(o => {
    const month = String(1 + Math.floor(rand() * 12)).padStart(2, "0");
    const limit = pick([3000, 5000, 8000, 10000, 15000]);
    o.cardId = appDb.cards.insertOne({
      userId: userId, cardProductId: o.prod.id, cardName: o.prod.name, network: o.prod.network,
      last4: String(1000 + Math.floor(rand() * 9000)), creditLimit: limit,
      currentBalance: round2(between(0, limit * 0.4)), apr: round2(between(17.99, 27.99)),
      expirationDate: month + "/" + (2028 + Math.floor(rand() * 4)), status: "active"
    }).insertedId;
  });
  customers.push({ userId, owned });
}

// ---------- 5. Transactions over the last 30 days ----------
const spend = {
  Groceries:     { merchants: ["Publix", "Whole Foods", "Costco", "Kroger", "Trader Joe's"], range: [24, 160] },
  Gas:           { merchants: ["Shell", "Chevron", "BP", "Wawa", "RaceTrac"],                range: [28, 70] },
  Dining:        { merchants: ["Chipotle", "Olive Garden", "Starbucks", "Chick-fil-A", "Nobu", "Panera"], range: [8, 95] },
  Travel:        { merchants: ["Delta Airlines", "Marriott", "Uber", "Southwest", "Hilton"], range: [45, 480] },
  Shopping:      { merchants: ["Amazon", "Target", "Best Buy", "Nike", "Walmart"],           range: [15, 210] },
  Entertainment: { merchants: ["Netflix", "Spotify", "AMC Theatres", "Steam", "Ticketmaster"], range: [9, 120] },
  Utilities:     { merchants: ["Duke Energy", "Xfinity", "AT&T", "Verizon"],                 range: [45, 180] },
  Other:         { merchants: ["CVS", "Home Depot", "PetSmart"],                             range: [12, 90] }
};
const categories = Object.keys(spend);
const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();

// Spread: ~25% in the last 24h, ~35% in days 2-7, ~40% in days 8-30
const randomTime = () => {
  const r = rand();
  if (r < 0.25) return now - between(0.05, 0.98) * DAY;
  if (r < 0.60) return now - between(1.1, 6.9) * DAY;
  return now - between(7.1, 29.5) * DAY;
};

const txs = [];
customers.forEach(c => {
  const howMany = 10 + Math.floor(rand() * 9); // 10-18 purchases each
  for (let k = 0; k < howMany; k++) {
    const category = pick(categories);
    // 60% of purchases go on the best card the customer has for that category, the rest on any card,
    // so each category shows a mix of "maximizing" and "missed rewards"
    const best = c.owned.reduce((a, b) => rateFor(b.prod, category) > rateFor(a.prod, category) ? b : a);
    const used = rand() < 0.6 ? best : pick(c.owned);
    const rate = rateFor(used.prod, category);
    const [lo, hi] = spend[category].range;
    const amount = round2(between(lo, hi));
    const status = rand() < 0.03 ? "declined" : "posted";
    txs.push({
      cardId: used.cardId, userId: c.userId, merchant: pick(spend[category].merchants), category: category,
      amount: amount, transactionDate: new Date(randomTime()), status: status,
      rewardRate: rate, rewardsEarned: status === "declined" ? 0 : round2(amount * rate), createdAt: new Date()
    });
  }
});
appDb.transactions.insertMany(txs);

print("Demo issuers created: " + issuers.length + " companies, " + allProducts.length + " products, " +
      customers.length + " customers, " + txs.length + " transactions.");
print("Company logins (CompanyDemo#2026): " + issuers.map(c => c.username).join(", "));
print("Customer logins (CustomerDemo#2026): demo01 ... demo16");
