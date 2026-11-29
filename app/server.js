const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const apiRouter = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// --- Database -------------------------------------------------------------
const url = process.env.MONGODB_URI; // No local DB
mongoose
  .connect(url)
  .then(() => console.log('MongoDB connected successfully via Mongoose'))
  .catch((err) => console.error('MongoDB connection error:', err));

// --- App ------------------------------------------------------------------
const app = express();

// Allow the React frontend, which runs at a different address, to call this API
app.use(cors());
// Turn JSON request bodies into a JavaScript object at req.body
app.use(express.json());
// Standard security headers for Best Practices
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Every API route lives under /api and is defined in ./routes
app.use('/api', apiRouter);

// Serve built React frontend (frontend/dist) in production when present
const frontendDistPath = path.join(__dirname, 'frontend', 'dist');
if (fs.existsSync(path.join(frontendDistPath, 'index.html'))) {
  // Long-term immutable cache for Vite hashed assets
  app.use(
    '/assets',
    express.static(path.join(frontendDistPath, 'assets'), {
      maxAge: '1y',
      immutable: true,
    })
  );
  app.use(
    express.static(frontendDistPath, {
      maxAge: '1h',
      index: false,
    })
  );
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(path.join(frontendDistPath, 'index.html'));
    }
    next();
  });
}

// Must come after all routes: unknown routes, then the central error handler
app.use(notFound);
app.use(errorHandler);

// Start listening only when run directly (node server.js), not when a test
// file loads the app with require()
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;
