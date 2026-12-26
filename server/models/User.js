const bcrypt = require('bcryptjs');
const { getDb } = require('../config/firebase');
const {
  COLLECTIONS,
  isValidId,
  serializeDoc,
  stripSensitiveUserFields,
  deleteSubcollection,
  getAllDocs,
  deleteCollection,
} = require('../config/firestoreHelpers');

const COLLECTION = COLLECTIONS.USERS;

const buildUserData = async (input) => {
  const now = new Date();
  let hashedPassword = input.password;
  if (typeof hashedPassword === 'string' && !hashedPassword.startsWith('$2')) {
    const salt = await bcrypt.genSalt(10);
    hashedPassword = await bcrypt.hash(hashedPassword, salt);
  }

  return {
    name: String(input.name || '').trim().slice(0, 100),
    email: String(input.email || '').trim().toLowerCase(),
    password: hashedPassword,
    phone: String(input.phone || '').trim(),
    role: input.role || 'donor',
    status: input.status || 'active',
    organizationName: String(input.organizationName || '').trim(),
    organizationType: input.organizationType || 'Individual',
    address: {
      street: input.address?.street || '',
      city: input.address?.city || 'Metropolis',
      state: input.address?.state || 'State',
      zip: input.address?.zip || '',
      coordinates: {
        lat: Number(input.address?.coordinates?.lat) || 28.6139,
        lng: Number(input.address?.coordinates?.lng) || 77.209,
      },
    },
    rewardPoints: typeof input.rewardPoints === 'number' ? Math.max(0, input.rewardPoints) : 0,
    weeklyRequestLimit: Number.isInteger(input.weeklyRequestLimit) ? input.weeklyRequestLimit : 3,
    weeklyRequestUsage: input.weeklyRequestUsage || null,
    preferences: {
      preferredCategories: Array.isArray(input.preferences?.preferredCategories)
        ? input.preferences.preferredCategories
        : [],
      maxDistanceKm: Number(input.preferences?.maxDistanceKm) || 20,
    },
    isVerified: input.isVerified !== undefined ? Boolean(input.isVerified) : true,
    governmentId: input.governmentId
      ? {
          type: input.governmentId.type || '',
          status: input.governmentId.status || 'Pending',
          rejectionReason: input.governmentId.rejectionReason || '',
          submittedAt: input.governmentId.submittedAt || null,
          reviewedAt: input.governmentId.reviewedAt || null,
          reviewedBy: input.governmentId.reviewedBy || null,
          mimeType: input.governmentId.mimeType || null,
          fileSize: input.governmentId.fileSize || null,
          hasDocument: Boolean(input.governmentId.hasDocument),
        }
      : null,
    createdAt: input.createdAt || now,
    updatedAt: now,
  };
};

const findById = async (id, { includePassword = false } = {}) => {
  if (!isValidId(id)) return null;
  const snap = await getDb().collection(COLLECTION).doc(id).get();
  if (!snap.exists) return null;
  const doc = serializeDoc(snap);
  return includePassword ? doc : stripSensitiveUserFields(doc);
};

const findByEmail = async (email, { includePassword = false } = {}) => {
  if (!email) return null;
  const normalized = String(email).trim().toLowerCase();
  const snap = await getDb()
    .collection(COLLECTION)
    .where('email', '==', normalized)
    .limit(1)
    .get();
  if (snap.empty) return null;
  const doc = serializeDoc(snap.docs[0]);
  return includePassword ? doc : stripSensitiveUserFields(doc);
};

const findAll = async (whereClauses = []) => {
  const docs = await getAllDocs(COLLECTION, whereClauses);
  return docs.map(stripSensitiveUserFields);
};

const create = async (input) => {
  const db = getDb();
  const email = String(input.email || '').trim().toLowerCase();
  const existing = await findByEmail(email);
  if (existing) {
    const err = new Error('A user with this email address already exists.');
    err.statusCode = 400;
    err.code = 'DUPLICATE_EMAIL';
    throw err;
  }

  const data = await buildUserData({ ...input, email });
  const ref = db.collection(COLLECTION).doc();
  await ref.set(data);
  const created = stripSensitiveUserFields({ ...data, _id: ref.id, id: ref.id });
  return created;
};

const updateById = async (id, updates) => {
  if (!isValidId(id)) return null;
  const ref = getDb().collection(COLLECTION).doc(id);
  const payload = { ...updates, updatedAt: new Date() };
  if (payload.password && !payload.password.startsWith('$2')) {
    const salt = await bcrypt.genSalt(10);
    payload.password = await bcrypt.hash(payload.password, salt);
  }
  await ref.update(payload);
  return findById(id);
};

const deleteById = async (id) => {
  if (!isValidId(id)) return false;
  const ref = getDb().collection(COLLECTION).doc(id);
  await deleteSubcollection(ref, COLLECTIONS.GOV_ID_CHUNKS);
  await ref.delete();
  return true;
};

const matchPassword = async (enteredPassword, hashedPassword) => {
  if (!enteredPassword || !hashedPassword) return false;
  return bcrypt.compare(enteredPassword, hashedPassword);
};

const count = async (whereClauses = []) => {
  const docs = await getAllDocs(COLLECTION, whereClauses);
  return docs.length;
};

const deleteAll = () => deleteCollection(COLLECTION);

module.exports = {
  COLLECTION,
  findById,
  findByEmail,
  findAll,
  create,
  updateById,
  deleteById,
  matchPassword,
  count,
  deleteAll,
  stripSensitiveUserFields,
};
