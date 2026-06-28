import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDB } from '../config/db.js';
import { ObjectId } from 'mongodb';
import { generateOTP, setOTP, getOTP, clearOTP, sendOTPEmail } from '../utils/mailer.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const isValidPassword = (p) => PASSWORD_REGEX.test(p || '');

const generateTokens = (userId, email, role = 'user') => {
  const access = jwt.sign({ id: userId, email, role }, process.env.JWT_SECRET, { expiresIn: '15m' });
  const refresh = jwt.sign({ id: userId, role }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
  return { access, refresh };
};

/* ─── Email verification for registration ─── */
router.post('/send-verification', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required.' });
    const db = getDB();
    const existing = await db.collection('users').findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ message: 'Email already registered.' });
    const code = generateOTP();
    setOTP(email, 'register', code);
    await sendOTPEmail(email, code, 'verify');
    res.json({ message: 'Verification code sent to your email.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body;
    const code = generateOTP();
    setOTP(email, 'register', code);
    await sendOTPEmail(email, code, 'verify');
    res.json({ message: 'Verification code resent.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/verify-email', async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) return res.status(400).json({ message: 'Email and code required.' });
    const stored = getOTP(email, 'register');
    if (!stored || stored !== code) return res.status(400).json({ message: 'Invalid or expired code.' });
    clearOTP(email, 'register');
    res.json({ message: 'Email verified.', verified: true });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

/* ─── User registration (role: user) ─── */
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, confirmPassword, dob, emailVerified } = req.body;
    if (!name || !email || !password || !confirmPassword || !dob)
      return res.status(400).json({ message: 'All fields are required.' });
    if (!emailVerified)
      return res.status(400).json({ message: 'Please verify your email first.' });
    if (password !== confirmPassword)
      return res.status(400).json({ message: 'Passwords do not match.' });
    if (!isValidPassword(password))
      return res.status(400).json({ message: 'Password must be 8+ chars with uppercase, lowercase, number, and symbol.' });

    const db = getDB();
    const existing = await db.collection('users').findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ message: 'Email already registered.' });

    const hashed = await bcrypt.hash(password, 12);
    const result = await db.collection('users').insertOne({
      name,
      email: email.toLowerCase(),
      password: hashed,
      dob,
      role: 'user',
      emailVerified: true,
      createdAt: new Date(),
    });

    const { access, refresh } = generateTokens(result.insertedId.toString(), email, 'user');
    res.status(201).json({
      token: access, refreshToken: refresh,
      user: { id: result.insertedId, name, email, role: 'user' },
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

/* ─── Legal Aid / NGO registration ─── */
router.post('/register-legalaid', async (req, res) => {
  try {
    const {
      name, email, password, confirmPassword,
      organisationName, address, pincode, phone,
      specialisations, description, emailVerified,
    } = req.body;

    if (!name || !email || !password || !confirmPassword || !organisationName || !address || !pincode || !phone || !specialisations?.length)
      return res.status(400).json({ message: 'All fields including specialisations are required.' });
    if (!emailVerified)
      return res.status(400).json({ message: 'Please verify your email first.' });
    if (password !== confirmPassword)
      return res.status(400).json({ message: 'Passwords do not match.' });
    if (!isValidPassword(password))
      return res.status(400).json({ message: 'Password must be 8+ chars with uppercase, lowercase, number, and symbol.' });
    if (!/^\d{6}$/.test(pincode))
      return res.status(400).json({ message: 'Pincode must be a 6-digit number.' });

    const db = getDB();
    const existing = await db.collection('users').findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ message: 'Email already registered.' });

    const hashed = await bcrypt.hash(password, 12);

    // Geocode pincode to get coordinates for geospatial queries
    let location = null;
    let geocodedCity = '', geocodedState = '';
    try {
      const geoRes = await fetch(
        `https://nominatim.openstreetmap.org/search?postalcode=${pincode}&country=India&format=json&limit=1&addressdetails=1`,
        { headers: { 'User-Agent': 'RightKnow-LegalAid/1.0' } }
      );
      const geoData = await geoRes.json();
      if (geoData.length) {
        const item = geoData[0];
        const addr = item.address || {};
        geocodedCity = addr.city || addr.town || addr.village || addr.county || '';
        geocodedState = addr.state || '';
        location = { type: 'Point', coordinates: [parseFloat(item.lon), parseFloat(item.lat)] };
      }
    } catch { /* geocoding optional */ }

    // Insert user account
    const userResult = await db.collection('users').insertOne({
      name,
      email: email.toLowerCase(),
      password: hashed,
      role: 'legalaid',
      emailVerified: true,
      createdAt: new Date(),
    });

    // Insert legal aid profile (pending admin approval)
    const legalAidResult = await db.collection('legalAids').insertOne({
      userId: userResult.insertedId,
      name: organisationName,
      contactPerson: name,
      email: email.toLowerCase(),
      phone,
      address,
      pincode,
      city: geocodedCity,
      state: geocodedState,
      specialisations: Array.isArray(specialisations) ? specialisations : [specialisations],
      description: description || '',
      location,
      isGovernment: false,
      status: 'pending', // pending | approved | rejected
      registeredAt: new Date(),
      updatedAt: new Date(),
    });

    const { access, refresh } = generateTokens(userResult.insertedId.toString(), email, 'legalaid');
    res.status(201).json({
      token: access, refreshToken: refresh,
      user: { id: userResult.insertedId, name, email, role: 'legalaid' },
      legalAidId: legalAidResult.insertedId,
      message: 'Registration successful. Your profile is under review by our admin team.',
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

/* ─── Login (all roles) ─── */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const db = getDB();
    const user = await db.collection('users').findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ message: 'Invalid credentials.' });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: 'Invalid credentials.' });

    const { access, refresh } = generateTokens(user._id.toString(), user.email, user.role || 'user');
    res.json({
      token: access, refreshToken: refresh,
      user: { id: user._id, name: user.name, email: user.email, role: user.role || 'user' },
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

/* ─── Refresh token ─── */
router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(401).json({ message: 'Refresh token missing.' });
  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const db = getDB();
    const user = await db.collection('users').findOne({ _id: new ObjectId(decoded.id) });
    if (!user) return res.status(401).json({ message: 'User not found.' });
    const { access, refresh } = generateTokens(user._id.toString(), user.email, user.role || 'user');
    res.json({ token: access, refreshToken: refresh });
  } catch { res.status(401).json({ message: 'Invalid refresh token.' }); }
});

/* ─── Get current user ─── */
router.get('/me', protect, async (req, res) => {
  try {
    const db = getDB();
    const user = await db.collection('users').findOne(
      { _id: new ObjectId(req.user.id) },
      { projection: { password: 0 } }
    );
    if (!user) return res.status(404).json({ message: 'User not found.' });

    // If legalaid, attach their profile
    let legalAidProfile = null;
    if (user.role === 'legalaid') {
      legalAidProfile = await db.collection('legalAids').findOne(
        { userId: new ObjectId(req.user.id) },
        { projection: { location: 0 } }
      );
    }
    res.json({ ...user, legalAidProfile });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

/* ─── Forgot password ─── */
router.post('/forgot-password/send-code', async (req, res) => {
  try {
    const { email } = req.body;
    const db = getDB();
    const user = await db.collection('users').findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ message: 'No account found with this email.' });
    const code = generateOTP();
    setOTP(email, 'reset', code);
    await sendOTPEmail(email, code, 'reset');
    res.json({ message: 'Password reset code sent.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/forgot-password/resend-code', async (req, res) => {
  try {
    const { email } = req.body;
    const db = getDB();
    const user = await db.collection('users').findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ message: 'No account with this email.' });
    const code = generateOTP();
    setOTP(email, 'reset', code);
    await sendOTPEmail(email, code, 'reset');
    res.json({ message: 'Code resent.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/forgot-password/verify-code', async (req, res) => {
  try {
    const { email, code } = req.body;
    const stored = getOTP(email, 'reset');
    if (!stored || stored !== code) return res.status(400).json({ message: 'Invalid or expired code.' });
    res.json({ message: 'Code verified.', verified: true });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/forgot-password/reset', async (req, res) => {
  try {
    const { email, code, password, confirmPassword } = req.body;
    const stored = getOTP(email, 'reset');
    if (!stored || stored !== code) return res.status(400).json({ message: 'Invalid or expired code.' });
    if (password !== confirmPassword) return res.status(400).json({ message: 'Passwords do not match.' });
    if (!isValidPassword(password)) return res.status(400).json({ message: 'Password too weak.' });
    const db = getDB();
    const hashed = await bcrypt.hash(password, 12);
    const result = await db.collection('users').updateOne(
      { email: email.toLowerCase() }, { $set: { password: hashed } }
    );
    if (result.matchedCount === 0) return res.status(404).json({ message: 'No account found.' });
    clearOTP(email, 'reset');
    res.json({ message: 'Password reset successfully.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

export default router;
