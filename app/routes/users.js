const express = require('express');
const users = require('../controllers/userController');
const validateObjectId = require('../middleware/validateObjectId');
const { requireAuth, requireSelf } = require('../middleware/auth');

const router = express.Router();

// Runs before any route below that contains :userId
router.param('userId', validateObjectId);

// POST:
// /api/users/create - Register a new user (open to everyone)
router.post('/create', users.createUser);

// /api/users/login
router.post('/login', users.login);

// POST /api/users/verify-email - confirm an email address using the emailed token
router.post('/verify-email', users.verifyEmail);

// POST /api/users/resend-verification - email a new verification link
router.post('/resend-verification', users.resendVerification);

// POST /api/users/forgot-password - email a password reset link (open to everyone)
router.post('/forgot-password', users.forgotPassword);

// POST /api/users/reset-password - set a new password using the emailed token
router.post('/reset-password', users.resetPassword);

// Everything below needs a logged-in user, and only their own account
// GET:
// /api/users/:userId - Fetch one user
router.get('/:userId', requireAuth(), requireSelf, users.getUser);

module.exports = router;
