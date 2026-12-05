import express from 'express';
import { ObjectId } from 'mongodb';
import { getDB } from '../config/db.js';
import { protect } from '../middleware/auth.js';
import { upload, uploadToCloudinary } from '../config/cloudinary.js';
import { extractTextFromFile } from '../utils/ocr.js';
import { analyseWithGemini } from '../utils/gemini.js';

const router = express.Router();
const uploadDoc = (req, res, next) =>
  upload.single('document')(req, res, (err) =>
    err ? res.status(400).json({ message: err.message }) : next()
  );
// POST /api/cases — Submit a new case (with optional file upload)
router.post('/', protect, uploadDoc, async (req, res) => {
  try {
    const { description, language = 'English' } = req.body;
    const db = getDB();

    let rawText = description || '';
    let documentUrl = null;
    let documentPublicId = null;

    // If file uploaded, OCR it
    if (req.file) {
      let ocrText;
      try {
        ocrText = await extractTextFromFile(req.file.buffer, req.file.mimetype);
      } catch (ocrErr) {
        console.error('OCR failed:', ocrErr.message);
        return res.status(422).json({ message: ocrErr.message });
      }
      rawText = ocrText + (description ? `\n\nAdditional context: ${description}` : '');

      // Saving a copy is optional, so an upload failure doesn't block the analysis
      try {
        const uploaded = await uploadToCloudinary(req.file.buffer);
        documentUrl = uploaded.secure_url;
        documentPublicId = uploaded.public_id;
      } catch (upErr) {
        console.error('Cloudinary upload failed:', upErr.message);
      }
    }
    
    if (!rawText.trim()) {
      return res.status(400).json({ message: 'Provide a document or description.' });
    }

    // AI analysis
    const analysis = await analyseWithGemini(rawText, language);

    const caseDoc = {
      userId: new ObjectId(req.user.id),
      description,
      documentUrl,
      documentPublicId,
      rawText: rawText.substring(0, 5000),
      language,
      analysis,
      shareId: generateShareId(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection('cases').insertOne(caseDoc);
    res.status(201).json({ ...caseDoc, _id: result.insertedId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// GET /api/cases — Get all cases for logged-in user
router.get('/', protect, async (req, res) => {
  try {
    const db = getDB();
    const cases = await db
      .collection('cases')
      .find({ userId: new ObjectId(req.user.id) })
      .sort({ createdAt: -1 })
      .project({ rawText: 0 })
      .toArray();
    res.json(cases);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/cases/:id — Get single case
router.get('/:id', protect, async (req, res) => {
  try {
    const db = getDB();
    const caseDoc = await db.collection('cases').findOne({
      _id: new ObjectId(req.params.id),
      userId: new ObjectId(req.user.id),
    });
    if (!caseDoc) return res.status(404).json({ message: 'Case not found.' });
    res.json(caseDoc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/cases/share/:shareId — Public shared case (no auth)
router.get('/share/:shareId', async (req, res) => {
  try {
    const db = getDB();
    const caseDoc = await db.collection('cases').findOne(
      { shareId: req.params.shareId },
      { projection: { rawText: 0, userId: 0 } }
    );
    if (!caseDoc) return res.status(404).json({ message: 'Shared case not found.' });
    res.json(caseDoc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/cases/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const db = getDB();
    await db.collection('cases').deleteOne({
      _id: new ObjectId(req.params.id),
      userId: new ObjectId(req.user.id),
    });
    res.json({ message: 'Case deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const generateShareId = () =>
  Math.random().toString(36).substring(2, 10) + Date.now().toString(36);

export default router;
