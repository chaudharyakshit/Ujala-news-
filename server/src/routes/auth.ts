import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import User from '../models/User';
import mongoose from 'mongoose';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = express.Router();

function isDemo() {
  return process.env.DEMO_MODE === 'true' || mongoose.connection.readyState !== 1;
}

function signToken(user: { _id: string; email: string; role: 'user'|'admin' }) {
  const secret = process.env.JWT_SECRET || 'dev_secret_change_me';
  return jwt.sign({ sub: user._id, email: user.email, role: user.role }, secret, { expiresIn: '7d' });
}

async function sendSmsOtp(phone: string, code: string) {
  // In this starter, we just log to console. Integrate Twilio or other SMS in production.
  console.log('SMS OTP to', phone, code);
}

function genOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendOtpEmail(to: string, code: string) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env as any;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    console.log('OTP (no SMTP configured):', to, code);
    return;
  }
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  await transporter.sendMail({
    from: SMTP_FROM || SMTP_USER,
    to,
    subject: 'Your Ujwala News verification code',
    text: `Your verification code is ${code}`,
    html: `<p>Your verification code is <b>${code}</b>. It expires in 10 minutes.</p>`
  });
}

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  if (isDemo()) {
    // In demo mode, pretend to send OTP and require verify step
    const { email, phone } = req.body || {};
    if (!email && !phone) return res.status(400).json({ error: 'missing_fields' });
    return res.json({ pending: true, email, phone });
  }
  try {
    const { name, email, phone, password } = req.body || {};
    if (!name || (!email && !phone) || !password) return res.status(400).json({ error: 'missing_fields' });
    const exist = await User.findOne(email ? { email } : { phone });
    if (exist) return res.status(409).json({ error: 'email_in_use' });
    const passwordHash = await bcrypt.hash(password, 10);
    const code = genOtp();
    const expires = new Date(Date.now() + 10 * 60 * 1000);
    const user = await User.create({ name, email, phone, passwordHash, role: 'user', isVerified: false, otpCode: code, otpExpires: expires });
    if (email) await sendOtpEmail(email, code);
    if (phone) await sendSmsOtp(phone, code);
    return res.json({ pending: true, email: user.email, phone: user.phone });
  } catch (e: any) {
    console.error('signup error', e?.message || e);
    return res.status(500).json({ error: 'signup_failed' });
  }
});

// OTP-first signup: step 1 - request code
router.post('/request-otp', async (req, res) => {
  if (isDemo()) {
    const { email, phone } = req.body || {};
    if (!email && !phone) return res.status(400).json({ error: 'missing_fields' });
    return res.json({ pending: true });
  }
  try {
    const { email, phone } = req.body || {};
    if (!email && !phone) return res.status(400).json({ error: 'missing_fields' });
    let user = await User.findOne(email ? { email } : { phone });
    if (user && user.isVerified) return res.status(409).json({ error: 'email_in_use' });
    const code = genOtp();
    const expires = new Date(Date.now() + 10 * 60 * 1000);
    if (!user) {
      const name = (email || phone || 'user').toString().split('@')[0];
      user = await User.create({ name, email, phone, passwordHash: await bcrypt.hash(Math.random().toString(36), 8), role: 'user', isVerified: false, otpCode: code, otpExpires: expires });
    } else {
      user.otpCode = code;
      user.otpExpires = expires;
      await user.save();
    }
    if (email) await sendOtpEmail(email, code);
    if (phone) await sendSmsOtp(phone, code);
    return res.json({ pending: true });
  } catch (e: any) {
    console.error('request-otp error', e?.message || e);
    return res.status(500).json({ error: 'request_failed' });
  }
});

// OTP-first signup: step 2 - verify code, issue temp token
router.post('/verify-otp', async (req, res) => {
  if (isDemo()) {
    const { email, phone, code } = req.body || {};
    if ((!email && !phone) || !code) return res.status(400).json({ error: 'missing_fields' });
    const secret = process.env.JWT_SECRET || 'dev_secret_change_me';
    const temp = jwt.sign({ stage: 'verified_contact', email, phone }, secret, { expiresIn: '15m' });
    return res.json({ tempToken: temp });
  }
  try {
    const { email, phone, code } = req.body || {};
    if ((!email && !phone) || !code) return res.status(400).json({ error: 'missing_fields' });
    const user = await User.findOne(email ? { email } : { phone });
    if (!user) return res.status(404).json({ error: 'not_found' });
    if (!user.otpCode || !user.otpExpires) return res.status(400).json({ error: 'no_otp' });
    if (new Date(user.otpExpires).getTime() < Date.now()) return res.status(400).json({ error: 'otp_expired' });
    if (String(user.otpCode) !== String(code)) return res.status(400).json({ error: 'otp_invalid' });
    // Issue a short-lived temp token to complete signup
    const secret = process.env.JWT_SECRET || 'dev_secret_change_me';
    const temp = jwt.sign({ stage: 'verified_contact', email, phone }, secret, { expiresIn: '15m' });
    return res.json({ tempToken: temp });
  } catch (e: any) {
    console.error('verify-otp error', e?.message || e);
    return res.status(500).json({ error: 'verify_failed' });
  }
});

// OTP-first signup: step 3 - complete profile (name + password)
router.post('/complete-signup', async (req, res) => {
  if (isDemo()) {
    const { tempToken, name, password } = req.body || {};
    if (!tempToken || !name || !password) return res.status(400).json({ error: 'missing_fields' });
    const secret = process.env.JWT_SECRET || 'dev_secret_change_me';
    const dec = jwt.verify(tempToken, secret) as any;
    const email = dec?.email as string | undefined;
    const phone = dec?.phone as string | undefined;
    if (!email && !phone) return res.status(400).json({ error: 'invalid_token' });
    const token = signToken({ _id: 'demo-user', email: email || `${phone}@demo`, role: 'user' });
    return res.json({ token, user: { id: 'demo-user', name, email: email || `${phone}@demo`, role: 'user' } });
  }
  try {
    const { tempToken, name, password } = req.body || {};
    if (!tempToken || !name || !password) return res.status(400).json({ error: 'missing_fields' });
    const secret = process.env.JWT_SECRET || 'dev_secret_change_me';
    const dec = jwt.verify(tempToken, secret) as any;
    if (!dec || dec.stage !== 'verified_contact' || (!dec.email && !dec.phone)) return res.status(400).json({ error: 'invalid_token' });
    const email = dec.email as string | undefined;
    const phone = dec.phone as string | undefined;
    const user = await User.findOne(email ? { email } : { phone });
    if (!user) return res.status(404).json({ error: 'not_found' });
    user.name = name;
    user.passwordHash = await bcrypt.hash(password, 10);
    user.isVerified = true;
    user.otpCode = undefined as any;
    user.otpExpires = undefined as any;
    await user.save();
    const token = signToken({ _id: user.id, email: user.email, role: user.role });
    return res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (e: any) {
    console.error('complete-signup error', e?.message || e);
    return res.status(500).json({ error: 'complete_failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  if (isDemo()) {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'missing_fields' });
    // Demo admin credentials
    if (email === 'demo1@example.com' && password === 'pass123') {
      const token = signToken({ _id: 'demo-admin', email, role: 'admin' });
      return res.json({ token, user: { id: 'demo-admin', name: 'Demo Admin', email, role: 'admin' } });
    }
    // Any other email/password -> normal demo user
    const token = signToken({ _id: 'demo-user', email, role: 'user' });
    return res.json({ token, user: { id: 'demo-user', name: email.split('@')[0] || 'User', email, role: 'user' } });
  }
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'missing_fields' });
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: 'invalid_credentials' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'invalid_credentials' });
    if (!user.isVerified) return res.status(403).json({ error: 'not_verified' });
    const token = signToken({ _id: user.id, email: user.email, role: user.role });
    return res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (e: any) {
    console.error('login error', e?.message || e);
    return res.status(500).json({ error: 'login_failed' });
  }
});

// POST /api/auth/verify (email + code)
router.post('/verify', async (req, res) => {
  try {
    const { email, code } = req.body || {};
    if (!email || !code) return res.status(400).json({ error: 'missing_fields' });
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'not_found' });
    if (user.isVerified) {
      const token = signToken({ _id: user.id, email: user.email, role: user.role });
      return res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    }
    if (!user.otpCode || !user.otpExpires) return res.status(400).json({ error: 'no_otp' });
    if (new Date(user.otpExpires).getTime() < Date.now()) return res.status(400).json({ error: 'otp_expired' });
    if (String(user.otpCode) !== String(code)) return res.status(400).json({ error: 'otp_invalid' });
    user.isVerified = true;
    user.otpCode = undefined as any;
    user.otpExpires = undefined as any;
    await user.save();
    const token = signToken({ _id: user.id, email: user.email, role: user.role });
    return res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (e: any) {
    console.error('verify error', e?.message || e);
    return res.status(500).json({ error: 'verify_failed' });
  }
});

// POST /api/auth/resend
router.post('/resend', async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ error: 'missing_fields' });
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'not_found' });
    if (user.isVerified) return res.json({ ok: true });
    const code = genOtp();
    user.otpCode = code;
    user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
    await sendOtpEmail(email, code);
    return res.json({ ok: true });
  } catch (e: any) {
    console.error('resend error', e?.message || e);
    return res.status(500).json({ error: 'resend_failed' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req: AuthRequest, res) => {
  return res.json({ user: req.user });
});

export default router;
