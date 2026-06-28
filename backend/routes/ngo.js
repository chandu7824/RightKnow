import express from 'express';
import fetch from 'node-fetch';
import { getDB } from '../config/db.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

/* ─────────────────────────────────────────────
   GEOCODING — pincode → { lat, lng, city, state }
   Uses Nominatim (OpenStreetMap). No API key needed.
   ───────────────────────────────────────────── */
const geocodePincode = async (pincode) => {
  const url = `https://nominatim.openstreetmap.org/search?postalcode=${pincode}&country=India&format=json&limit=1&addressdetails=1`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'RightKnow-LegalAid-App/1.0 (mca-capstone@svuniversity.edu.in)' },
  });
  const data = await res.json();
  if (!data.length) return null;

  const item = data[0];
  const addr = item.address || {};

  return {
    lat: parseFloat(item.lat),
    lng: parseFloat(item.lon),
    city: addr.city || addr.town || addr.village || addr.county || '',
    state: addr.state || '',
    district: addr.state_district || addr.county || '',
  };
};

/* ─────────────────────────────────────────────
   STATIC LEGAL AID DATABASE
   Covers major districts across India.
   Used when MongoDB has no matching records.
   ───────────────────────────────────────────── */
const STATIC_LEGAL_AIDS = [
  // ── Andhra Pradesh ──
  {
    name: 'District Legal Services Authority — Vijayawada',
    address: 'Krishna District Courts Complex, Vijayawada, Andhra Pradesh 520001',
    phone: '0866-2444512',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [80.6480, 16.5062] },
    isGovernment: true,
    stateKeywords: ['andhra pradesh', 'ap'],
    cityKeywords: ['vijayawada', 'krishna', 'machilipatnam'],
  },
  {
    name: 'District Legal Services Authority — Visakhapatnam',
    address: 'District Courts Compound, Visakhapatnam, Andhra Pradesh 530002',
    phone: '0891-2560500',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [83.3032, 17.6868] },
    isGovernment: true,
    stateKeywords: ['andhra pradesh', 'ap'],
    cityKeywords: ['visakhapatnam', 'vizag'],
  },
  {
    name: 'District Legal Services Authority — Guntur',
    address: 'District Courts, Guntur, Andhra Pradesh 522001',
    phone: '0863-2229190',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [80.4365, 16.3067] },
    isGovernment: true,
    stateKeywords: ['andhra pradesh', 'ap'],
    cityKeywords: ['guntur'],
  },
  {
    name: 'AP State Legal Services Authority',
    address: 'High Court Complex, Amaravati, Andhra Pradesh 522503',
    phone: '0863-2288012',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [80.3512, 16.5157] },
    isGovernment: true,
    stateKeywords: ['andhra pradesh', 'ap'],
    cityKeywords: ['amaravati', 'vijayawada', 'guntur', 'krishna'],
  },
  {
    name: 'Human Rights & Law Network — AP Chapter',
    address: 'Eluru Road, Vijayawada, Andhra Pradesh 520002',
    phone: '0866-2439901',
    specialisations: ['Labour Law', 'Criminal', 'Family Law'],
    location: { type: 'Point', coordinates: [80.6570, 16.5220] },
    isGovernment: false,
    stateKeywords: ['andhra pradesh', 'ap'],
    cityKeywords: ['vijayawada', 'krishna'],
  },
  {
    name: 'District Legal Services Authority — Tirupati',
    address: 'District Courts, Tirupati, Andhra Pradesh 517501',
    phone: '0877-2289090',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [79.4192, 13.6288] },
    isGovernment: true,
    stateKeywords: ['andhra pradesh', 'ap'],
    cityKeywords: ['tirupati', 'chittoor'],
  },
  {
    name: 'District Legal Services Authority — Kurnool',
    address: 'District Courts, Kurnool, Andhra Pradesh 518001',
    phone: '08518-220012',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [78.0373, 15.8281] },
    isGovernment: true,
    stateKeywords: ['andhra pradesh', 'ap'],
    cityKeywords: ['kurnool'],
  },
  {
    name: 'District Legal Services Authority — Nellore',
    address: 'District Courts, Nellore, Andhra Pradesh 524001',
    phone: '0861-2320002',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [79.9864, 14.4426] },
    isGovernment: true,
    stateKeywords: ['andhra pradesh', 'ap'],
    cityKeywords: ['nellore'],
  },

  // ── Telangana ──
  {
    name: 'District Legal Services Authority — Hyderabad',
    address: 'City Civil Courts, Nampally, Hyderabad, Telangana 500001',
    phone: '040-23456789',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [78.4744, 17.3850] },
    isGovernment: true,
    stateKeywords: ['telangana', 'ts'],
    cityKeywords: ['hyderabad', 'secunderabad', 'cyberabad', 'nampally', 'begumpet', 'banjara hills', 'jubilee hills', 'kondapur', 'gachibowli', 'hitec city'],
  },
  {
    name: 'Telangana State Legal Services Authority',
    address: 'High Court of Telangana, Nampally, Hyderabad 500001',
    phone: '040-23236930',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [78.4726, 17.3780] },
    isGovernment: true,
    stateKeywords: ['telangana', 'ts'],
    cityKeywords: ['hyderabad', 'secunderabad', 'rangareddy', 'medchal'],
  },
  {
    name: 'Human Rights Law Network — Hyderabad',
    address: '1-8-1/B, Begumpet, Hyderabad, Telangana 500016',
    phone: '040-27764099',
    specialisations: ['Labour Law', 'Criminal', 'Family Law'],
    location: { type: 'Point', coordinates: [78.4636, 17.4456] },
    isGovernment: false,
    stateKeywords: ['telangana', 'ts'],
    cityKeywords: ['hyderabad', 'begumpet', 'secunderabad'],
  },
  {
    name: 'Consumer Guidance Society of India — Hyderabad',
    address: '304, Deepti Chambers, Punjagutta, Hyderabad 500082',
    phone: '040-23374887',
    specialisations: ['Consumer Protection'],
    location: { type: 'Point', coordinates: [78.4523, 17.4200] },
    isGovernment: false,
    stateKeywords: ['telangana', 'ts'],
    cityKeywords: ['hyderabad', 'punjagutta', 'banjara hills'],
  },
  {
    name: 'District Legal Services Authority — Warangal',
    address: 'District Courts, Warangal, Telangana 506001',
    phone: '0870-2421001',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [79.5941, 17.9784] },
    isGovernment: true,
    stateKeywords: ['telangana', 'ts'],
    cityKeywords: ['warangal', 'hanamkonda'],
  },

  // ── Karnataka ──
  {
    name: 'Karnataka State Legal Services Authority',
    address: 'High Court of Karnataka, Bengaluru 560001',
    phone: '080-22111714',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [77.5946, 12.9716] },
    isGovernment: true,
    stateKeywords: ['karnataka', 'ka'],
    cityKeywords: ['bengaluru', 'bangalore'],
  },
  {
    name: 'District Legal Services Authority — Mysuru',
    address: 'District Courts, Mysuru, Karnataka 570001',
    phone: '0821-2529299',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [76.6394, 12.2958] },
    isGovernment: true,
    stateKeywords: ['karnataka', 'ka'],
    cityKeywords: ['mysuru', 'mysore'],
  },

  // ── Tamil Nadu ──
  {
    name: 'Tamil Nadu State Legal Services Authority',
    address: 'High Court, Chennai, Tamil Nadu 600104',
    phone: '044-25335805',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [80.2707, 13.0827] },
    isGovernment: true,
    stateKeywords: ['tamil nadu', 'tn'],
    cityKeywords: ['chennai', 'madras'],
  },
  {
    name: 'District Legal Services Authority — Coimbatore',
    address: 'District Courts, Coimbatore, Tamil Nadu 641001',
    phone: '0422-2399790',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [76.9558, 11.0168] },
    isGovernment: true,
    stateKeywords: ['tamil nadu', 'tn'],
    cityKeywords: ['coimbatore'],
  },

  // ── Maharashtra ──
  {
    name: 'Maharashtra State Legal Services Authority',
    address: 'Bombay High Court, Mumbai, Maharashtra 400032',
    phone: '022-22699000',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [72.8777, 19.0760] },
    isGovernment: true,
    stateKeywords: ['maharashtra', 'mh'],
    cityKeywords: ['mumbai', 'pune', 'nagpur', 'thane'],
  },
  {
    name: 'District Legal Services Authority — Pune',
    address: 'District Courts, Pune, Maharashtra 411001',
    phone: '020-26123820',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [73.8567, 18.5204] },
    isGovernment: true,
    stateKeywords: ['maharashtra', 'mh'],
    cityKeywords: ['pune'],
  },

  // ── Delhi ──
  {
    name: 'Delhi State Legal Services Authority',
    address: 'Patiala House Courts, New Delhi 110001',
    phone: '011-23070001',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [77.2090, 28.6139] },
    isGovernment: true,
    stateKeywords: ['delhi', 'new delhi', 'nct'],
    cityKeywords: ['delhi', 'new delhi'],
  },

  // ── Nationwide helplines (always available) ──
  {
    name: 'National Legal Services Authority (NALSA) Helpline',
    address: 'Toll-free helpline — available nationwide 24×7',
    phone: '15100',
    specialisations: ['Tenant Rights', 'Labour Law', 'Consumer Protection', 'Family Law', 'Criminal'],
    location: { type: 'Point', coordinates: [77.2090, 28.6139] },
    isGovernment: true,
    stateKeywords: [],
    cityKeywords: [],
    isNationwide: true,
  },
  {
    name: 'National Consumer Helpline',
    address: 'Toll-free helpline — available nationwide',
    phone: '1800-11-4000',
    specialisations: ['Consumer Protection'],
    location: { type: 'Point', coordinates: [77.2090, 28.6139] },
    isGovernment: true,
    stateKeywords: [],
    cityKeywords: [],
    isNationwide: true,
  },
  {
    name: 'Labour Helpline (Ministry of Labour)',
    address: 'Toll-free helpline — available nationwide',
    phone: '1800-11-6666',
    specialisations: ['Labour Law'],
    location: { type: 'Point', coordinates: [77.2090, 28.6139] },
    isGovernment: true,
    stateKeywords: [],
    cityKeywords: [],
    isNationwide: true,
  },
];

/* ─────────────────────────────────────────────
   DISTANCE helper (Haversine formula, km)
   ───────────────────────────────────────────── */
const haversineKm = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/* ─────────────────────────────────────────────
   STATIC SEARCH — finds legal aids from the
   static list matching pincode geocode result
   ───────────────────────────────────────────── */
const searchStaticLegalAids = (geoResult, category) => {
  const { lat, lng, city, state, district } = geoResult;
  const cityLow = (city + ' ' + district).toLowerCase();
  const stateLow = state.toLowerCase();

  const score = (aid) => {
    let s = 0;
    // City match
    if (aid.cityKeywords?.some(k => cityLow.includes(k))) s += 30;
    // State match
    if (aid.stateKeywords?.some(k => stateLow.includes(k))) s += 20;
    // Distance score (closer = higher score)
    const km = haversineKm(lat, lng, aid.location.coordinates[1], aid.location.coordinates[0]);
    s += Math.max(0, 50 - km * 0.1);
    // Category match
    if (category && aid.specialisations?.includes(category)) s += 25;
    // Nationwide always included with low score
    if (aid.isNationwide) s += 5;
    return s;
  };

  // Filter: must have either city/state match OR be nationwide OR within 300km
  const candidates = STATIC_LEGAL_AIDS.filter(aid => {
    if (aid.isNationwide) return true;
    if (aid.stateKeywords?.some(k => stateLow.includes(k))) return true;
    if (aid.cityKeywords?.some(k => cityLow.includes(k))) return true;
    const km = haversineKm(lat, lng, aid.location.coordinates[1], aid.location.coordinates[0]);
    return km <= 300;
  });

  // Sort by score, return top 5
  return candidates
    .sort((a, b) => score(b) - score(a))
    .slice(0, 5)
    .map(({ stateKeywords, cityKeywords, isNationwide, ...rest }) => rest);
};

/* ─────────────────────────────────────────────
   GET /api/ngo?pincode=500004&category=Labour+Law
   Multi-strategy: MongoDB → static → nationwide
   ───────────────────────────────────────────── */
router.get('/', protect, async (req, res) => {
  try {
    const { pincode, category } = req.query;
    if (!pincode) return res.status(400).json({ message: 'Pincode is required.' });

    // 1. Geocode the pincode
    const geoResult = await geocodePincode(pincode);
    if (!geoResult) {
      return res.status(404).json({
        message: `Could not resolve pincode ${pincode} to coordinates. Please verify the pincode and try again.`,
      });
    }

    const { lat, lng } = geoResult;
    let ngos = [];
    let source = 'mongodb';

    // 2. Try MongoDB with progressively wider radii
    try {
      const db = getDB();

      const radii = [50000, 150000, 500000]; // 50km → 150km → 500km
      for (const maxDistance of radii) {
        const query = {
          location: {
            $near: {
              $geometry: { type: 'Point', coordinates: [lng, lat] },
              $maxDistance: maxDistance,
            },
          },
          status: 'approved',
        };
        if (category) query.specialisations = { $in: [category] };

        ngos = await db.collection('legalAids').find(query).limit(5).toArray();
        if (ngos.length > 0) break;
      }

      // 3. MongoDB fallback: government-only (nationwide) 
      if (!ngos.length) {
        const fallbackQuery = { isGovernment: true, status: 'approved' };
        if (category) fallbackQuery.specialisations = { $in: [category] };
        ngos = await db.collection('legalAids').find(fallbackQuery).limit(5).toArray();
      }
    } catch (dbErr) {
      // DB error (no index, connection issue) — fall through to static data
      console.warn('MongoDB query failed, using static data:', dbErr.message);
    }

    // 4. If still no results, use curated static legal aid data
    if (!ngos.length) {
      ngos = searchStaticLegalAids(geoResult, category);
      source = 'static';
    }

    // 5. Always append nationwide helplines if under 3 results
    if (ngos.length < 3) {
      const nationwide = STATIC_LEGAL_AIDS
        .filter(a => a.isNationwide && (!category || a.specialisations.includes(category)))
        .map(({ stateKeywords, cityKeywords, isNationwide, ...rest }) => rest);
      // Merge without duplicates (by phone)
      const existingPhones = new Set(ngos.map(n => n.phone));
      for (const n of nationwide) {
        if (!existingPhones.has(n.phone)) ngos.push(n);
      }
    }

    res.json({
      ngos,
      coordinates: { lat, lng },
      location: {
        city: geoResult.city,
        state: geoResult.state,
        district: geoResult.district,
      },
      source,
    });
  } catch (err) {
    console.error('NGO route error:', err);
    res.status(500).json({ message: err.message });
  }
});

/* ─────────────────────────────────────────────
   POST /api/ngo/seed — Seed rich NGO data
   ───────────────────────────────────────────── */
router.post('/seed', async (req, res) => {
  try {
    const db = getDB();

    const seedData = STATIC_LEGAL_AIDS
      .filter(a => !a.isNationwide)
      .map(({ stateKeywords, cityKeywords, isNationwide, ...rest }) => rest);

    // Add nationwide ones without the helper fields
    const nationwide = STATIC_LEGAL_AIDS
      .filter(a => a.isNationwide)
      .map(({ stateKeywords, cityKeywords, isNationwide, ...rest }) => rest);

    const allSeed = [...seedData, ...nationwide];

    await db.collection('legalAids').deleteMany({});
    await db.collection('legalAids').insertMany(allSeed);

    // Ensure geospatial index exists
    await db.collection('legalAids').createIndex({ location: '2dsphere' });

    res.json({ message: `Seeded ${allSeed.length} legal aid records across India.` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
