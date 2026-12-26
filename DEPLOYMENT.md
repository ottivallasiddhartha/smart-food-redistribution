# Deployment Guide (Firebase + Render + Vercel)

This project uses **Firebase Cloud Firestore** as its database via the `firebase-admin` SDK on the Express backend (`server/`), with the React/Vite frontend in `client/`.

---

## 1. Set Up Firebase Cloud Firestore (Free Spark Plan Works)

1. Go to https://console.firebase.google.com and create a project (or open an existing one).
2. In the left menu, click **Build → Firestore Database → Create database**.
   - Choose **Start in production mode** (recommended — the included `firestore.rules` locks down direct client access since all traffic goes through your Express backend).
   - Pick the region closest to your users / Render region.
3. Click the gear icon (⚙️) → **Project settings → Service accounts**.
4. Click **Generate new private key** → confirm → download the JSON file.
   - **Never commit this JSON file to GitHub.** (`serviceAccountKey.json` and `*-firebase-adminsdk-*.json` are already in `.gitignore`.)

> Government ID images (up to 5 MB) are stored as chunked base64 documents in a private Firestore subcollection (`users/{userId}/governmentIdChunks`), so **no Firebase Cloud Storage / Blaze billing plan is required**.

---

## 2. Deploy Backend on Render (`server/`)

1. Go to https://dashboard.render.com → **New + → Web Service**.
2. Connect GitHub and select **`ottivallasiddhartha/smart-food-redistribution`**.
3. Configure:
   - **Branch:** `main`
   - **Root Directory:** `server`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Add **Environment Variables**:
   - `NODE_ENV` = `production`
   - `JWT_SECRET` = *(a long random secret string)*
   - `CLIENT_URL` = `http://localhost:5173` *(update to your exact Vercel URL after Step 3, no trailing slash)*
   - `FIREBASE_SERVICE_ACCOUNT_JSON` = *(paste the full contents of your downloaded service account JSON file as a single line)*
     - *Alternative:* base64-encode the JSON and set `FIREBASE_SERVICE_ACCOUNT_BASE64`, **or** set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` separately.
5. Deploy and open `https://<your-render-service>.onrender.com/api/health` to confirm:
   - `"status": "healthy"`
   - `"database": { "connected": true, "provider": "Firebase Cloud Firestore" }`
   - On first start against an empty Firestore database, demo users and sample listings are auto-seeded.

---

## 3. Deploy Frontend on Vercel (`client/`)

1. Go to https://vercel.com/new and import **`ottivallasiddhartha/smart-food-redistribution`**.
2. Configure:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `client`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add **Environment Variable**:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com/api` *(include `/api`, no trailing slash)*
4. Click **Deploy** and copy your live Vercel URL (e.g., `https://smart-food-redistribution.vercel.app`).

*(SPA fallback routing is already configured in `client/vercel.json`.)*

---

## 4. Final CORS Hookup

1. Go back to **Render → Environment** and update `CLIENT_URL` to your exact Vercel URL (e.g., `https://smart-food-redistribution.vercel.app`).
2. Save and let Render redeploy.
3. Verify your app works end-to-end (browse listings, log in with `admin@example.com` / `DemoPassword123!`, and refresh a nested route like `/donor/dashboard`).

---

## Local Development

1. Place your downloaded Firebase service account key at `server/serviceAccountKey.json` (gitignored), **or** set `FIREBASE_SERVICE_ACCOUNT_JSON` in `server/.env`.
2. Start backend: `cd server && npm run dev`
3. Start frontend: `cd client && npm run dev`
4. Run integration tests (requires Firestore Emulator or a dedicated test Firebase project): `cd server && npm test`
