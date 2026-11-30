# mernCreditCard

## Premise

It's common for people to have many credit cards, but it's uncommon for people to make the most of those credit cards. Our app SpendSignal is meant to help maximize your rewards. After every purchase you can input it into our app, select the category and the card you used, and then see the rewards you made versus the rewards you could have made if you had optimized your credit cards perfectly! It helps improve financial literacy and make the most of your rewards!

You can also visit this site as a company, seeing what spending looks like on the cards you issue, and how often these credit card holders are maximizing their usage.

## Architecture

SpendSignal uses the MERN stack, which is MongoDB, Express, React, and Node.js. We also have a mobile app built with React Native and Expo. The website and mobile app both use the same backend, so they work with the same accounts, cards, and transactions.

```text
React website (Vite)       React Native mobile app (Expo)
         |                            |
         +---------- HTTP/JSON -------+
                        |
                 Express / Node.js
                     /api routes
                        |
                    Controllers
                        |
                 Mongoose models
                        |
                      MongoDB
```

- **Website:** React, React Router, and Tailwind CSS. Vite runs the development server and builds the website for deployment.
- **Mobile:** React Native with TypeScript, Expo, and Expo Router. It has screens for cards, transactions, spending analysis, and the company and admin portals.
- **Backend:** Express handles requests under `/api`. Routes send requests to controllers, which handle account management, cards, transactions, and reward calculations. Middleware checks login tokens, account roles, and IDs, and handles errors.
- **Database:** MongoDB stores the data, and Mongoose defines the models and their validation. The backend can connect to MongoDB Atlas or a local MongoDB instance.
- **Login:** Passwords are hashed with bcrypt, and requests to protected endpoints use JWT bearer tokens. The website stores its token in local storage, and the native mobile app uses Expo SecureStore.

### How the data fits together

There are four main collections:

| Collection | What it stores |
| --- | --- |
| `users` | Accounts with a `user`, `company`, or `admin` role, along with login and email verification information. |
| `cardProducts` | The type of card, its network, annual fee, reward rates, and the company that issues it. |
| `cards` | A card belonging to a user, linked to a card product, with details like its last four digits, balance, and credit limit. |
| `transactions` | Purchases linked to a user and their card, including the merchant, category, amount, and rewards earned. |

A card product holds the reward rules, while a user's card holds their own card details. This lets multiple people have the same type of card without having to duplicate the reward rules for everyone.

### How the reward analysis works

When you add a purchase, you enter the merchant, category, amount, and card used. The backend gets the reward rate for that category from the card product, or uses its base rate if there isn't a special rate for that category.

The spending analysis breaks down posted transactions by category and compares the card you used with your currently active cards. If you spent $100 on dining with a 1% card, but had another card that earns 3% on dining, it shows the $2 you could have earned by using that card instead. The comparison uses the cards you have and their current reward rates.

The categories are Groceries, Gas, Dining, Travel, Shopping, Entertainment, Utilities, and Other. Reward rates are stored as decimals, so `0.03` means 3% back.

## What you can do

- **As a user:** Create an account, verify your email, add or delete cards and transactions, see your spending breakdown, and find purchases where another card would have earned more rewards. The website also has password reset pages.
- **As a company:** See spending, rewards paid, and how often customers used their best card over the last day, week, or month. Category analysis only includes spending on products linked to your company account through `issuerId`.
- **As an admin:** View accounts, create company and admin accounts, and change account passwords. Regular registration creates a user account.

Purchases are entered manually, so you don't need to connect a bank account to use the app.

## Project structure

```text
app/
  server.js          Express entry point and built website hosting
  routes/            API endpoints
  controllers/       Account, card, transaction, and portal logic
  middleware/        Authentication, access checks, validation, and errors
  models/            Mongoose models for the four collections
  config/            JWT settings, password checks, and email delivery
  databaseSchema/    Database setup and demo data scripts
  frontend/          React website
  mobile/            React Native / Expo app
  tests/             Jest API tests and in-memory database setup
  test/              Separate Node.js test files
  mernEndpoints/     API request collection with local and production environments
docker-compose.yml   MongoDB, backend, and website development containers
.github/workflows/   CI and DigitalOcean deployment workflows
```

## Running the project

You'll need Node.js and npm, plus a MongoDB connection. The backend and website Dockerfiles use Node.js 22. Run the commands below from the repository root unless a step says otherwise.

### Backend

Copy `app/.env.example` to `app/.env` and fill in your database connection and JWT secret:

```dotenv
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/creditcardapp
JWT_SECRET=replace_with_your_own_secret
JWT_EXPIRES_IN=1h
APP_BASE_URL=http://localhost:5173
```

Use your Atlas connection string for `MONGODB_URI` if you're using Atlas. `APP_BASE_URL` controls where email verification and password reset links send you.

```sh
cd app
npm install
npm run dev
```

The API runs at `http://localhost:5000`. You can check that it's responding at `http://localhost:5000/api/ping`.

### Website

In another terminal:

```sh
cd app/frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

The website currently has its API address set to `https://mern.teedlej.com` in `app/frontend/src/services/api.js`. To use your local backend, change `API_BASE_URL` in that file to `http://localhost:5000`. Setting `VITE_API_URL` in an environment file or Docker Compose won't change it, since the API client doesn't read that variable.

### Mobile app

```sh
cd app/mobile
npm install
npm start
```

Use the Expo development server to open the app on a supported simulator or device. The mobile app also defaults to `https://mern.teedlej.com`. To use a different backend, create `app/mobile/.env` and set:

```dotenv
EXPO_PUBLIC_API_URL=http://YOUR_COMPUTER_LAN_IP:5000
```

Use your computer's network address when testing on a physical phone, since `localhost` on the phone points to the phone itself. Restart Expo after changing the environment file.

### Docker

With Docker Compose installed, create `app/.env` as described above and run:

```sh
docker compose up --build
```

This starts MongoDB on port 27017, the API on 5000, and the website on 5173. The mobile app runs separately. There is also a Compose file inside `app/` for running the same services from that directory.

The root Compose file points the API at the MongoDB container by default, overriding `MONGODB_URI` from `app/.env`. It also supplies JWT defaults; set `JWT_SECRET` and `JWT_EXPIRES_IN` in your shell or a root `.env` to override those values. The website still needs the API address change above to use the local backend.

## Email and demo data

New user accounts need email verification before login. For local development, leaving `SMTP_HOST` unset prints verification and password reset links in the backend console. To send emails, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM` in the backend environment. Verification links default to 24 hours, and password reset links default to 30 minutes; `EMAIL_VERIFY_HOURS` and `RESET_TOKEN_MINUTES` can change those limits.

`app/databaseSchema/CreditCard.js` sets up the collections and initial sample data. Docker runs it automatically when the MongoDB data volume is first initialized. Running this script manually drops and recreates the four collections, so only use it on a database you intend to reset.

`app/databaseSchema/DemoIssuers.js` adds four demo companies, their card products, 16 customers, and about 30 days of transactions for testing the company portal. It replaces its previous demo records when rerun. The script includes its demo login details. To load it into a local development database from the repository root:

```sh
mongosh "mongodb://127.0.0.1:27017/creditcardapp" --file app/databaseSchema/DemoIssuers.js
```

## API

All endpoints start with `/api`. Protected requests send `Authorization: Bearer <token>`.

| Route | Purpose |
| --- | --- |
| `/api/ping` | Basic API health check. |
| `/api/users` | Registration, login, email verification, password resets, and fetching your account. |
| `/api/cards` | Add, list, view, and delete your cards. `/products` lists and creates card products. |
| `/api/transactions` | Add, list, view, and delete your purchases. `/analysis` returns the spending and missed reward breakdown. |
| `/api/company` | Company-only spending summaries and category analysis. |
| `/api/admin` | Admin-only account listing, account creation, and password changes. |

The request collection in `app/mernEndpoints/` has example requests for the health check, users, and cards.

## Testing and deployment

The backend test command is `npm test` from `app/`. It targets `app/tests/`, which uses Jest, Supertest, and an in-memory MongoDB instance. Those three test dependencies are currently missing from `app/package.json`, so a fresh install needs them before the test command can run:

```sh
cd app
npm install --save-dev jest supertest mongodb-memory-server
npm test
```

The first test run may download a MongoDB binary. The files under `app/test/` are separate and aren't included by the Jest configuration.

Build the website with `npm run build` from `app/frontend/`. When `app/frontend/dist/index.html` exists, Express serves the built website along with the API, so both can run from the same server.

The deployment workflow runs on pushes to `main` or a manual trigger. It connects to the DigitalOcean droplet over SSH, pulls the code, installs dependencies, builds the website, and restarts the backend with PM2. It uses the `DROPLET_HOST`, `DROPLET_USER`, and `DROPLET_SSH_KEY` GitHub secrets. The separate Node.js CI workflow currently runs npm commands from the repository root, while the backend package is under `app/`, so that workflow needs its working directory adjusted before it can check the backend correctly.
