# Found ID!

**Tagline:** Lost something? Let AI find it.

Found ID! is a full-stack, AI-powered campus Lost & Found platform that connects students who have lost belongings with students and campus staff who have found them. It combines multi-agent AI analysis, transparent weighted similarity matching, privacy-first ownership verification, in-app notifications, and staff/admin recovery coordination.

---

## Architecture Overview

- **Frontend (`client/`):** React + Vite + Tailwind CSS + React Router + Lucide React
- **Backend (`server/`):** Node.js + Express.js + Mongoose + JWT/HTTP-only cookies + bcrypt + Helmet + CORS + Rate Limiting + Multer
- **Database:** MongoDB (`User`, `ItemReport`, `Match`, `Verification`, `Recovery`, `Notification`)
- **Multi-Agent AI Pipeline (`server/src/agents/`):**
  1. **Image Intelligence Agent** (`imageIntelligence.agent.js`): Analyzes item photos via Gemini Vision when configured, with deterministic metadata fallback.
  2. **Description Understanding Agent** (`descriptionUnderstanding.agent.js`): Normalizes descriptions and campus synonyms (e.g., `"bottle"` ↔ `"flask"`, `"cap"` ↔ `"lid"`) with optional Gemini enrichment.
  3. **Matching Agent** (`matching.agent.js`): Evaluates opposite-type open reports using configurable weighted scoring (`20%` category, `30%` description, `20%` visual/image, `15%` colour & brand, `10%` campus location proximity, `5%` date compatibility) and generates human-readable match reasons without creating duplicates.
  4. **Ownership Verification Agent** (`ownershipVerification.agent.js`): Generates non-revealing questions from private found-item attributes, evaluates claimant answers, and escalates uncertain cases to campus staff.
  5. **Notification & Coordination Agent** (`notificationCoordination.agent.js`): Creates deduplicated in-app notifications and dispatches optional FCM push alerts.
  6. **Agent Orchestrator** (`orchestrator.js`): Runs the pipeline with retries, duplicate prevention, and error isolation.

---

## Security & Privacy Highlights

- Passwords hashed with `bcryptjs`; JWT stored in `httpOnly` cookies + Bearer support.
- Public registration enforces the `student` role (client-supplied roles are ignored).
- `privateCharacteristics` on `ItemReport` is excluded from queries by default (`select: false`) and never exposed on public browse pages or to other students.
- Long numeric sequences (e.g., IDs/serials) in found descriptions are masked in public views.
- Rate limiting protects auth, report creation, and verification endpoints.
- Uploaded images are MIME-checked (`image/jpeg`, `image/png`, `image/webp`) and capped at 5 MB.

---

## Environment Setup

1. Copy `.env.example` values:
   - Create `server/.env` from `server/.env.example`
   - Create `client/.env` from `client/.env.example`
2. Ensure MongoDB is running locally at `mongodb://127.0.0.1:27017/found_id` (or set `MONGODB_URI` to your MongoDB Atlas connection string).
3. Optional Google Services (application works fully with built-in fallbacks when omitted):
   - **Google Gemini API:** Set `GEMINI_API_KEY` (and optional `GEMINI_MODEL`, default `gemini-2.5-flash`) in `server/.env`.
   - **Google Sign-In (OAuth 2.0):** Set `GOOGLE_CLIENT_ID` in `server/.env` (and optionally `VITE_GOOGLE_CLIENT_ID` in `client/.env`). Backend verifies Google ID tokens against Google's JWKS before issuing session tokens.
   - **Firebase Storage & FCM:** Set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, and `FIREBASE_STORAGE_BUCKET` in `server/.env` (plus `VITE_FIREBASE_*` in `client/.env` for web push). When omitted, uploads store safely in `server/uploads/` and notifications run in-app.
   - **Google Maps Platform:** Set `GOOGLE_MAPS_API_KEY` in `server/.env` and `VITE_GOOGLE_MAPS_API_KEY` in `client/.env`. When omitted, structured campus zone coordinates and location pins are used.

---

## Running the Application

```bash
# 1. Install dependencies (root, server, client)
npm install
npm --prefix server install
npm --prefix client install

# 2. Optional: seed demo accounts & sample lost/found bottle reports
# Demo accounts (password: DemoPass123!):
#   student@campus.edu (student), finder@campus.edu (student),
#   staff@campus.edu (staff), admin@campus.edu (admin)
npm --prefix server run seed

# 3. Start backend API (http://localhost:5000) and frontend (http://localhost:5173)
npm run dev
```

---

## Verification & Tests

```bash
# Run backend unit & integration tests (uses isolated test DBs, no Gemini key needed)
npm test

# Run frontend ESLint
npm run lint

# Build frontend production bundle
npm run build
```
