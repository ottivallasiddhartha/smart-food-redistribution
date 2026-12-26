const fs = require('fs');
const path = require('path');
const { initializeApp, getApps, cert, applicationDefault, deleteApp } = require('firebase-admin/app');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');

let firebaseApp = null;
let firestoreDb = null;
let activeMode = null;

const normalizeServiceAccount = (raw) => {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Firebase service account must be a valid JSON object.');
  }
  const sa = { ...raw };
  if (typeof sa.private_key === 'string') {
    sa.private_key = sa.private_key.replace(/\\n/g, '\n');
  }
  if (!sa.project_id || !sa.client_email || !sa.private_key) {
    throw new Error(
      'Firebase service account is missing required fields (project_id, client_email, private_key).'
    );
  }
  return sa;
};

const loadFirebaseConfig = () => {
  // Option 1: Firestore Emulator (local dev/testing)
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    activeMode = `emulator (${process.env.FIRESTORE_EMULATOR_HOST})`;
    return {
      projectId: process.env.FIREBASE_PROJECT_ID || 'demo-smart-food',
    };
  }

  // Option 2: Raw JSON string (recommended for Render)
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON && process.env.FIREBASE_SERVICE_ACCOUNT_JSON.trim()) {
    const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON.trim());
    const sa = normalizeServiceAccount(parsed);
    activeMode = `cloud (${sa.project_id})`;
    return {
      credential: cert(sa),
      projectId: sa.project_id,
    };
  }

  // Option 3: Base64-encoded service account JSON
  if (process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 && process.env.FIREBASE_SERVICE_ACCOUNT_BASE64.trim()) {
    const decoded = Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64.trim(), 'base64').toString('utf8');
    const parsed = JSON.parse(decoded);
    const sa = normalizeServiceAccount(parsed);
    activeMode = `cloud (${sa.project_id})`;
    return {
      credential: cert(sa),
      projectId: sa.project_id,
    };
  }

  // Option 4: Individual environment variables
  if (
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY
  ) {
    const sa = normalizeServiceAccount({
      project_id: process.env.FIREBASE_PROJECT_ID.trim(),
      client_email: process.env.FIREBASE_CLIENT_EMAIL.trim(),
      private_key: process.env.FIREBASE_PRIVATE_KEY,
    });
    activeMode = `cloud (${sa.project_id})`;
    return {
      credential: cert(sa),
      projectId: sa.project_id,
    };
  }

  // Option 5: GOOGLE_APPLICATION_CREDENTIALS file path
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS && process.env.GOOGLE_APPLICATION_CREDENTIALS.trim()) {
    const rawPath = process.env.GOOGLE_APPLICATION_CREDENTIALS.trim();
    const resolvedPath = path.isAbsolute(rawPath) ? rawPath : path.resolve(__dirname, '..', rawPath);
    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`GOOGLE_APPLICATION_CREDENTIALS file not found at: ${resolvedPath}`);
    }
    const parsed = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
    const sa = normalizeServiceAccount(parsed);
    activeMode = `cloud (${sa.project_id})`;
    return {
      credential: cert(sa),
      projectId: sa.project_id,
    };
  }

  // Option 6: Auto-detect server/serviceAccountKey.json for convenient local dev
  const defaultKeyPath = path.resolve(__dirname, '..', 'serviceAccountKey.json');
  if (fs.existsSync(defaultKeyPath)) {
    const parsed = JSON.parse(fs.readFileSync(defaultKeyPath, 'utf8'));
    const sa = normalizeServiceAccount(parsed);
    activeMode = `cloud (${sa.project_id})`;
    return {
      credential: cert(sa),
      projectId: sa.project_id,
    };
  }

  // Option 7: Application Default Credentials (e.g. GCP environments)
  if (process.env.K_SERVICE || process.env.GOOGLE_CLOUD_PROJECT) {
    const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;
    activeMode = `adc (${projectId})`;
    return {
      credential: applicationDefault(),
      projectId,
    };
  }

  throw new Error(
    'Firebase credentials not configured. Set one of: FIREBASE_SERVICE_ACCOUNT_JSON, ' +
    'FIREBASE_SERVICE_ACCOUNT_BASE64, (FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY), ' +
    'GOOGLE_APPLICATION_CREDENTIALS, place server/serviceAccountKey.json, or set FIRESTORE_EMULATOR_HOST.'
  );
};

const initFirebase = () => {
  if (firestoreDb) {
    return firestoreDb;
  }

  const existingApps = getApps();
  if (existingApps.length > 0) {
    firebaseApp = existingApps[0];
  } else {
    const config = loadFirebaseConfig();
    firebaseApp = initializeApp(config);
  }

  firestoreDb = getFirestore(firebaseApp);
  try {
    firestoreDb.settings({ ignoreUndefinedProperties: true });
  } catch (err) {
    // settings() throws if already called on the same instance; safe to ignore
  }

  return firestoreDb;
};

const getDb = () => {
  if (!firestoreDb) {
    return initFirebase();
  }
  return firestoreDb;
};

const getDbInfo = () => ({
  connected: Boolean(firestoreDb),
  provider: 'Firebase Cloud Firestore',
  mode: activeMode || 'not initialized',
  projectId: firebaseApp?.options?.projectId || process.env.FIREBASE_PROJECT_ID || null,
});

const closeFirebase = async () => {
  if (firebaseApp) {
    try {
      if (firestoreDb && typeof firestoreDb.terminate === 'function') {
        await firestoreDb.terminate();
      }
      await deleteApp(firebaseApp);
    } catch (err) {
      // Ignore cleanup errors during shutdown
    }
    firebaseApp = null;
    firestoreDb = null;
    activeMode = null;
  }
};

module.exports = {
  initFirebase,
  getDb,
  getDbInfo,
  closeFirebase,
  FieldValue,
  Timestamp,
};
