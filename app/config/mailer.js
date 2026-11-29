// Sends the account emails (email verification and password reset).
//
// Set these in .env to send real email through any SMTP provider
// (Gmail app password, SendGrid, Mailgun, etc.):
//   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM
// If SMTP_HOST is not set (local development), the link is printed to the
// server console instead, so the flows can still be tested.
const nodemailer = require('nodemailer');

const APP_BASE_URL = (process.env.APP_BASE_URL || 'https://mern.teedlej.com').replace(/\/$/, '');

let transporter = null;
if (process.env.SMTP_HOST) {
  const port = Number(process.env.SMTP_PORT) || 587;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465, // true for 465, STARTTLS for 587
    // Give up quickly if the mail server can't be reached (some hosts block SMTP)
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined
  });
}

// Usernames are typed by users, so escape them before putting them in HTML
const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function deliver({ to, username, link, subject, intro, button, outro }) {
  if (!transporter) {
    console.log(`[mailer] SMTP not configured. ${subject} link for ${username}: ${link}`);
    return;
  }

  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text: `Hi ${username},\n\n${intro}\n\n${link}\n\n${outro}`,
    html:
      `<p>Hi ${escapeHtml(username)},</p>` +
      `<p>${escapeHtml(intro)}</p>` +
      `<p><a href="${link}">${escapeHtml(button)}</a></p>` +
      `<p>${escapeHtml(outro)}</p>`
  });
}

exports.sendVerificationEmail = ({ to, username, token, hours }) =>
  deliver({
    to,
    username,
    link: `${APP_BASE_URL}/verify-email?token=${token}`,
    subject: 'Verify your SpendSignal email address',
    intro: `Welcome to SpendSignal! Confirm your email address to finish creating your account. This link works for ${hours} hours.`,
    button: 'Verify my email',
    outro: "If you didn't create this account, you can ignore this email."
  });

exports.sendPasswordResetEmail = ({ to, username, token, minutes }) =>
  deliver({
    to,
    username,
    link: `${APP_BASE_URL}/reset-password?token=${token}`,
    subject: 'Reset your SpendSignal password',
    intro: `We received a request to reset your SpendSignal password. This link works for ${minutes} minutes.`,
    button: 'Reset my password',
    outro: "If you didn't ask for this, you can ignore this email and your password will stay the same."
  });
