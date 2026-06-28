import express from 'express';
import { ObjectId } from 'mongodb';
import { getDB } from '../config/db.js';
import { protect, adminOnly } from '../middleware/auth.js';
import bcrypt from 'bcryptjs';

const router = express.Router();

// All admin routes require authentication + admin role
router.use(protect, adminOnly);

/* ══════════════════════════════════════════
   DASHBOARD STATS
══════════════════════════════════════════ */
router.get('/stats', async (req, res) => {
  try {
    const db = getDB();
    const [totalUsers, totalLegalAids, pendingLegalAids, approvedLegalAids, totalCases] = await Promise.all([
      db.collection('users').countDocuments({ role: { $ne: 'admin' } }),
      db.collection('legalAids').countDocuments(),
      db.collection('legalAids').countDocuments({ status: 'pending' }),
      db.collection('legalAids').countDocuments({ status: 'approved' }),
      db.collection('cases').countDocuments(),
    ]);
    res.json({ totalUsers, totalLegalAids, pendingLegalAids, approvedLegalAids, totalCases });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

/* ══════════════════════════════════════════
   USER MANAGEMENT
══════════════════════════════════════════ */
// GET all users (paginated)
router.get('/users', async (req, res) => {
  try {
    const db = getDB();
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const search = req.query.search || '';
    const role = req.query.role || '';

    const filter = { role: { $ne: 'admin' } };
    if (search) filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
    if (role) filter.role = role;

    const [users, total] = await Promise.all([
      db.collection('users')
        .find(filter, { projection: { password: 0 } })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
      db.collection('users').countDocuments(filter),
    ]);
    res.json({ users, total, page, pages: Math.ceil(total / limit) });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET single user
router.get('/users/:id', async (req, res) => {
  try {
    const db = getDB();
    const user = await db.collection('users').findOne(
      { _id: new ObjectId(req.params.id) },
      { projection: { password: 0 } }
    );
    if (!user) return res.status(404).json({ message: 'User not found.' });
    let legalAidProfile = null;
    if (user.role === 'legalaid') {
      legalAidProfile = await db.collection('legalAids').findOne({ userId: new ObjectId(req.params.id) });
    }
    res.json({ ...user, legalAidProfile });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PATCH update user (name, role, suspend)
router.patch('/users/:id', async (req, res) => {
  try {
    const db = getDB();
    const { name, suspended } = req.body;
    const update = { updatedAt: new Date() };
    if (name !== undefined) update.name = name;
    if (suspended !== undefined) update.suspended = suspended;

    await db.collection('users').updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: update }
    );
    res.json({ message: 'User updated.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// DELETE user
router.delete('/users/:id', async (req, res) => {
  try {
    const db = getDB();
    const userId = new ObjectId(req.params.id);
    await Promise.all([
      db.collection('users').deleteOne({ _id: userId }),
      db.collection('cases').deleteMany({ userId }),
      db.collection('legalAids').deleteMany({ userId }),
    ]);
    res.json({ message: 'User and all related data deleted.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

/* ══════════════════════════════════════════
   LEGAL AID MANAGEMENT
══════════════════════════════════════════ */
// GET all legal aids (paginated, filterable)
router.get('/legalaid', async (req, res) => {
  try {
    const db = getDB();
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const status = req.query.status || '';
    const search = req.query.search || '';
    const specialisation = req.query.specialisation || '';

    const filter = {};
    if (status) filter.status = status;
    if (specialisation) filter.specialisations = { $in: [specialisation] };
    if (search) filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { city: { $regex: search, $options: 'i' } },
      { pincode: { $regex: search, $options: 'i' } },
    ];

    const [legalAids, total] = await Promise.all([
      db.collection('legalAids')
        .find(filter)
        .sort({ registeredAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
      db.collection('legalAids').countDocuments(filter),
    ]);
    res.json({ legalAids, total, page, pages: Math.ceil(total / limit) });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET single legal aid
router.get('/legalaid/:id', async (req, res) => {
  try {
    const db = getDB();
    const legalAid = await db.collection('legalAids').findOne({ _id: new ObjectId(req.params.id) });
    if (!legalAid) return res.status(404).json({ message: 'Legal aid not found.' });
    res.json(legalAid);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PATCH approve / reject / update legal aid
router.patch('/legalaid/:id', async (req, res) => {
  try {
    const db = getDB();
    const { status, name, address, pincode, phone, specialisations, description, isGovernment, adminNote } = req.body;
    const update = { updatedAt: new Date() };
    if (status) update.status = status;
    if (name) update.name = name;
    if (address) update.address = address;
    if (phone) update.phone = phone;
    if (specialisations) update.specialisations = specialisations;
    if (description !== undefined) update.description = description;
    if (isGovernment !== undefined) update.isGovernment = isGovernment;
    if (adminNote !== undefined) update.adminNote = adminNote;

    // Re-geocode if pincode changed
    if (pincode) {
      update.pincode = pincode;
      try {
        const geoRes = await fetch(
          `https://nominatim.openstreetmap.org/search?postalcode=${pincode}&country=India&format=json&limit=1&addressdetails=1`,
          { headers: { 'User-Agent': 'RightKnow-Admin/1.0' } }
        );
        const geoData = await geoRes.json();
        if (geoData.length) {
          const item = geoData[0];
          const addr = item.address || {};
          update.city = addr.city || addr.town || addr.village || addr.county || '';
          update.state = addr.state || '';
          update.location = { type: 'Point', coordinates: [parseFloat(item.lon), parseFloat(item.lat)] };
        }
      } catch { /* geocoding optional */ }
    }

    await db.collection('legalAids').updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: update }
    );
    res.json({ message: `Legal aid ${status ? status : 'updated'}.` });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST create a legal aid directly (admin adds seed/government orgs)
router.post('/legalaid', async (req, res) => {
  try {
    const db = getDB();
    const { name, email, phone, address, pincode, specialisations, description, isGovernment } = req.body;
    if (!name || !phone || !address || !pincode || !specialisations?.length)
      return res.status(400).json({ message: 'name, phone, address, pincode, and specialisations are required.' });

    // Geocode
    let location = null;
    let city = '', state = '';
    try {
      const geoRes = await fetch(
        `https://nominatim.openstreetmap.org/search?postalcode=${pincode}&country=India&format=json&limit=1&addressdetails=1`,
        { headers: { 'User-Agent': 'RightKnow-Admin/1.0' } }
      );
      const geoData = await geoRes.json();
      if (geoData.length) {
        const item = geoData[0];
        const addr = item.address || {};
        city = addr.city || addr.town || addr.village || addr.county || '';
        state = addr.state || '';
        location = { type: 'Point', coordinates: [parseFloat(item.lon), parseFloat(item.lat)] };
      }
    } catch { /* geocoding optional */ }

    const result = await db.collection('legalAids').insertOne({
      name, email: email?.toLowerCase() || '', phone, address, pincode,
      city, state, location,
      specialisations: Array.isArray(specialisations) ? specialisations : [specialisations],
      description: description || '',
      isGovernment: isGovernment ?? true,
      status: 'approved',
      registeredAt: new Date(),
      updatedAt: new Date(),
    });
    res.status(201).json({ message: 'Legal aid created.', id: result.insertedId });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// DELETE legal aid
router.delete('/legalaid/:id', async (req, res) => {
  try {
    const db = getDB();
    await db.collection('legalAids').deleteOne({ _id: new ObjectId(req.params.id) });
    res.json({ message: 'Legal aid deleted.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

export default router;
