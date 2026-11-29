const User = require('../models/User');
const { createToken } = require('../middleware/auth');
const crypto = require('crypto');
const {isPasswordValid} = require('../config/utils');
const { sendPasswordResetEmail, sendVerificationEmail } = require('../config/mailer');

const RESET_TOKEN_MINUTES = Number(process.env.RESET_TOKEN_MINUTES) || 30;
const EMAIL_VERIFY_HOURS = Number(process.env.EMAIL_VERIFY_HOURS) || 24;
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Creates a token for the emailed link. Only its hash is stored.
const newVerificationToken = () => {
  const token = crypto.randomBytes(32).toString('hex');
  return {
    token,
    hash: sha256(token),
    expires: new Date(Date.now() + EMAIL_VERIFY_HOURS * 60 * 60 * 1000)
  };
};

// Emails a verification link; a failure is logged, not thrown, because the
// user can always ask for another link with /resend-verification.
const emailVerificationLink = async (user, token) => {
  try {
    await sendVerificationEmail({
      to: user.email,
      username: user.username,
      token,
      hours: EMAIL_VERIFY_HOURS
    });
  } catch (mailErr) {
    console.error('Could not send verification email:', mailErr.message);
  }
};
// POST 

// /api/users/create
exports.createUser = async (req, res, next) => {
  try {
    const { firstName = '', lastName = '', username, password, email = '' } = req.body || {};

    if (!username || !password) {
      return res.status(400).json({ error: 'username and password are required' });
    }

    if (await User.exists({ username: String(username) })) {
      return res.status(409).json({ error: 'A user with that username already exists' });
    }

    const passwordRet = isPasswordValid(password);

    if (!passwordRet.valid){
      return res.status(400).json({ error: passwordRet.error });
    }

    // The email is required: it is where the verification link is sent.
    const cleanEmail = String(email).trim();
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      return res.status(400).json({ error: 'A valid email address is required' });
    }
    // One account per email, so verification and password reset links are unambiguous
    if (await User.exists({ email: cleanEmail }).collation({ locale: 'en', strength: 2 })) {
      return res.status(409).json({ error: 'An account with that email already exists' });
    }
    const verification = newVerificationToken();
    // role is intentionally not read from the request body: letting clients
    // choose their own role would let anyone register as an admin.
    // The password is hashed by the User model before it is saved.
    const user = await User.create({
      firstName: String(firstName),
      lastName: String(lastName),
      username: String(username),
      passwordHash: String(password),
      email: cleanEmail,
      role: 'user',
      // Must click the emailed link before they can sign in
      emailVerified: false,
      emailVerificationTokenHash: verification.hash,
      emailVerificationExpires: verification.expires
    });

    // Not awaited: the response shouldn't wait on the mail server. Failures are logged.
    emailVerificationLink(user, verification.token);

    // No token yet: the account can't sign in until the email is verified.
    res
      .status(201)
      .location(`/api/users/${user._id}`)
      .json({
        message: 'Account created. Check your email for a verification link before signing in.',
        user
      });
  } catch (err) {
    next(err);
  }
};

// /api/users/login
exports.login = async (req, res, next) => {
  try {
    const { username, password } = req.body || {};

    if (!username || !password) {
      return res.status(400).json({ error: 'username and password are required' });
    }

    // String() matters: without it, a body like {"login": {"$ne": null}}
    // becomes a MongoDB operator instead of a username.
    // The password field is hidden by default (select: false), so ask for it.
    const user = await User.findOne({ username: String(username) }).select('+passwordHash');
    // Same message whether the login or the password was wrong, so the
    // response doesn't reveal which usernames exist.
    if (!user || !(await user.checkPassword(String(password)))) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    // Checked after the password, so only the account's owner learns it is unverified.
    // Accounts without the field (older or admin-created) count as verified.
    if (user.emailVerified === false) {
      return res.status(403).json({
        error: 'Please verify your email address before signing in.',
        code: 'EMAIL_NOT_VERIFIED'
      });
    }

    res.status(200).json({ token: createToken(user), user });
  } catch (err) {
    next(err);
  }
};

// GET 
// /api/users/:userId
exports.getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId).lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.status(200).json(user);
  } catch (err) {
    next(err);
  }
};


// POST /api/users/forgot-password
// Emails a one-time reset link. The response is always the same, whether or
// not the email belongs to an account, so it can't be used to find out who
// has an account.
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body || {};

    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'email is required' });
    }

    const generic = {
      message: 'If an account exists for that email, a password reset link has been sent.'
    };

    // Case-insensitive match (collation strength 2). String() blocks operator injection.
    const user = await User.findOne({ email: email.trim() })
      .collation({ locale: 'en', strength: 2 });

    if (user && user.email) {
      // The raw token goes in the email; only its hash is stored.
      const token = crypto.randomBytes(32).toString('hex');
      await User.updateOne(
        { _id: user._id },
        {
          resetPasswordTokenHash: sha256(token),
          resetPasswordExpires: new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000)
        }
      );

      // Not awaited: the response shouldn't wait on the mail server (and a
      // response that is slower for real accounts would reveal which exist).
      // A failure is logged, and the response stays generic.
      sendPasswordResetEmail({
        to: user.email,
        username: user.username,
        token,
        minutes: RESET_TOKEN_MINUTES
      }).catch((mailErr) => {
        console.error('Could not send password reset email:', mailErr.message);
      });
    }

    res.status(200).json(generic);
  } catch (err) {
    next(err);
  }
};

// POST /api/users/reset-password
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body || {};

    if (!token || !password) {
      return res.status(400).json({ error: 'token and password are required' });
    }

    const passwordRet = isPasswordValid(password);
    if (!passwordRet.valid) {
      return res.status(400).json({ error: passwordRet.error });
    }

    const user = await User.findOne({
      resetPasswordTokenHash: sha256(String(token)),
      resetPasswordExpires: { $gt: new Date() }
    }).select('+resetPasswordTokenHash +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ error: 'Reset link is invalid or has expired' });
    }

    // Setting passwordHash triggers the model's pre-save hashing middleware.
    // Clearing the token makes the link single-use.
    user.passwordHash = String(password);
    user.passwordUpdatedAt = new Date();
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpires = null;
    // Receiving the reset email also proves they own the address
    if (user.emailVerified === false) user.emailVerified = true;
    await user.save();

    res.status(200).json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    next(err);
  }
};


// POST /api/users/verify-email
exports.verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.body || {};

    if (!token) {
      return res.status(400).json({ error: 'token is required' });
    }

    const user = await User.findOne({
      emailVerificationTokenHash: sha256(String(token)),
      emailVerificationExpires: { $gt: new Date() }
    }).select('+emailVerificationTokenHash +emailVerificationExpires');

    if (!user) {
      return res.status(400).json({ error: 'Verification link is invalid or has expired' });
    }

    user.emailVerified = true;
    user.emailVerificationTokenHash = null;
    user.emailVerificationExpires = null;
    await user.save();

    res.status(200).json({ message: 'Email verified. You can now sign in.' });
  } catch (err) {
    next(err);
  }
};

// POST /api/users/resend-verification
// Same response whether or not the email has an account or is already verified.
exports.resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body || {};

    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'email is required' });
    }

    const generic = {
      message: 'If that account still needs verification, a new link has been sent.'
    };

    const user = await User.findOne({ email: email.trim() })
      .collation({ locale: 'en', strength: 2 });

    if (user && user.emailVerified === false) {
      const verification = newVerificationToken();
      await User.updateOne(
        { _id: user._id },
        {
          emailVerificationTokenHash: verification.hash,
          emailVerificationExpires: verification.expires
        }
      );
      emailVerificationLink(user, verification.token);
    }

    res.status(200).json(generic);
  } catch (err) {
    next(err);
  }
};
