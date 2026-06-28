# RightKnow — AI-Powered Legal Rights Assistant

**MERN Stack Capstone · Sri Venkateswara University, MCA Final Year**

> An AI-powered platform where any Indian citizen can upload a legal notice or describe their situation, receive a plain-language explanation of their rights, understand urgency, and connect to free legal aid — in under two minutes.

---

## Project Structure

```
rightknow/
├── backend/          Node.js + Express + MongoDB (native driver)
└── frontend/         React + Vite + Tailwind CSS
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend | Node.js + Express.js (ESM) |
| Database | MongoDB (native driver — no Mongoose) |
| AI | Google Gemini 2.5 Flash API |
| OCR | Tesseract.js |
| File Storage | Cloudinary |
| Auth | JWT (access + refresh tokens) |
| Geocoding | Nominatim (OpenStreetMap) — free, no API key |
| Map Display | Leaflet.js + OSM tiles — free, no API key |
| Proximity query | MongoDB `$near` geospatial index |

---

## Setup — Backend

```bash
cd backend
npm install
cp .env.example .env
# Fill in all values in .env
npm run dev
```

### Required `.env` values

| Key | Where to get |
|---|---|
| `MONGO_URI` | MongoDB Atlas → Connect → Drivers |
| `JWT_SECRET` | Any random 32+ char string |
| `JWT_REFRESH_SECRET` | Different random 32+ char string |
| `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET` | cloudinary.com → Dashboard |
| `GEMINI_API_KEY` | aistudio.google.com → Get API Key |
| *(no map key needed)* | Geocoding uses Nominatim (OSM) — free, no signup |

After first run, seed sample NGO data:
```bash
curl -X POST http://localhost:5000/api/ngo/seed
```

---

## Setup — Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`. API calls proxy to `http://localhost:5000` via Vite config.

---

## API Endpoints

### Auth
| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Refresh access token |
| GET | `/api/auth/me` | Get current user (protected) |

### Cases
| Method | Route | Description |
|---|---|---|
| POST | `/api/cases` | Submit case with optional file (protected) |
| GET | `/api/cases` | Get all user cases (protected) |
| GET | `/api/cases/:id` | Get single case (protected) |
| GET | `/api/cases/share/:shareId` | Public shared case view |
| DELETE | `/api/cases/:id` | Delete case (protected) |

### NGO
| Method | Route | Description |
|---|---|---|
| GET | `/api/ngo?pincode=500001&category=Labour+Law` | Find NGOs by pincode + category (protected) |
| POST | `/api/ngo/seed` | Seed sample data (dev only) |

---

## MongoDB Collections

- **users** — `{ name, email, password, createdAt }`
- **cases** — `{ userId, description, documentUrl, rawText, language, analysis, shareId, createdAt }`
- **legalAids** — `{ name, address, phone, specialisations, location (GeoJSON Point), isGovernment }`

### Indexes
- `users.email` — unique
- `cases.userId + createdAt` — compound
- `legalAids.location` — 2dsphere (geospatial)

---

## AI Analysis (Gemini 2.5 Flash)

Each submission triggers a single Gemini API call that returns structured JSON:

```json
{
  "summary": "...",
  "category": "Tenant Rights | Consumer Protection | Labour Law | Criminal | Family Law",
  "urgency": "High | Medium | Low",
  "urgencyReason": "...",
  "clauses": [{ "title": "...", "original": "...", "plain": "..." }],
  "userRights": ["..."],
  "recommendedActions": ["..."]
}
```

Languages supported: English, Hindi, Telugu.

---

## Features

- Document upload (PDF/image) with Tesseract.js OCR
- AI clause extraction and plain-language explanation
- Urgency detection with alerting for High-urgency cases
- Automatic issue classification into 5 legal categories
- Geolocation-based free legal aid NGO matching (Nominatim geocoding + Leaflet map)
- Case history dashboard with share links
- JWT auth with access + refresh token rotation
- Multilingual output (English, Hindi, Telugu)
