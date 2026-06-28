import express from 'express';
import { ObjectId } from 'mongodb';
import { getDB } from '../config/db.js';
import { protect, legalAidOnly } from '../middleware/auth.js';

const router = express.Router();

// GET my legal aid profile
router.get('/profile', protect, legalAidOnly, async (req, res) => {
  try {
    const db = getDB();
    const profile = await db.collection('legalAids').findOne({ userId: new ObjectId(req.user.id) });
    if (!profile) return res.status(404).json({ message: 'Profile not found.' });
    res.json(profile);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PATCH update my legal aid profile (name, phone, address, description, specialisations)
router.patch('/profile', protect, legalAidOnly, async (req, res) => {
  try {
    const db = getDB();
    const { name, phone, address, description, specialisations } = req.body;
    const update = { updatedAt: new Date(), status: 'pending' }; // re-review after edits
    if (name) update.name = name;
    if (phone) update.phone = phone;
    if (address) update.address = address;
    if (description !== undefined) update.description = description;
    if (specialisations?.length) update.specialisations = specialisations;

    await db.collection('legalAids').updateOne(
      { userId: new ObjectId(req.user.id) },
      { $set: update }
    );
    res.json({ message: 'Profile updated. It will be re-reviewed by admin.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

export default router;
