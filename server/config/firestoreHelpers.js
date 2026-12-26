const { getDb, Timestamp, FieldValue } = require('./firebase');

const COLLECTIONS = {
  USERS: 'users',
  FOOD_LISTINGS: 'foodListings',
  FOOD_REQUESTS: 'foodRequests',
  REDISTRIBUTIONS: 'redistributions',
  REWARDS: 'rewards',
  REWARD_RULES: 'rewardRules',
  NOTIFICATIONS: 'notifications',
  ADMIN_LOGS: 'adminLogs',
  SYSTEM_SETTINGS: 'systemSettings',
  GOV_ID_CHUNKS: 'governmentIdChunks',
};

const isValidId = (id) => {
  if (typeof id !== 'string') return false;
  const trimmed = id.trim();
  if (!trimmed || trimmed.length > 128) return false;
  if (trimmed === '.' || trimmed === '..') return false;
  if (/[\/\s]/.test(trimmed)) return false;
  return true;
};

const isTimestampLike = (val) =>
  val &&
  typeof val === 'object' &&
  (val instanceof Timestamp || typeof val.toDate === 'function');

const toDate = (val) => {
  if (!val) return null;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val;
  if (isTimestampLike(val)) {
    const d = val.toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
};

const convertTimestamps = (value) => {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value;
  if (isTimestampLike(value)) return value.toDate();
  if (Buffer.isBuffer(value)) return value;
  if (Array.isArray(value)) return value.map(convertTimestamps);
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = convertTimestamps(v);
    }
    return out;
  }
  return value;
};

const serializeDoc = (docSnap) => {
  if (!docSnap || !docSnap.exists) return null;
  const data = convertTimestamps(docSnap.data() || {});
  return {
    ...data,
    _id: docSnap.id,
    id: docSnap.id,
  };
};

const getNestedValue = (obj, dotPath) => {
  if (!obj || !dotPath) return undefined;
  return dotPath.split('.').reduce((acc, part) => (acc != null ? acc[part] : undefined), obj);
};

const setNestedValue = (target, dotPath, value) => {
  if (value === undefined) return;
  const parts = dotPath.split('.');
  let current = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (!current[key] || typeof current[key] !== 'object') {
      current[key] = {};
    }
    current = current[key];
  }
  current[parts[parts.length - 1]] = value;
};

const pickFields = (doc, fields) => {
  if (!doc) return null;
  if (!fields || fields.length === 0) return { ...doc };
  const result = {
    _id: doc._id || doc.id,
    id: doc.id || doc._id,
  };
  for (const field of fields) {
    const val = getNestedValue(doc, field);
    if (val !== undefined) {
      setNestedValue(result, field, val);
    }
  }
  return result;
};

const stripSensitiveUserFields = (userDoc) => {
  if (!userDoc) return null;
  const copy = { ...userDoc };
  delete copy.password;
  if (copy.governmentId && typeof copy.governmentId === 'object') {
    const { documentData, ...safeGovId } = copy.governmentId;
    copy.governmentId = safeGovId;
  }
  return copy;
};

const batchGetByIds = async (collectionName, ids, projection = null) => {
  const uniqueIds = [...new Set(ids.filter((id) => isValidId(id)))];
  const map = new Map();
  if (uniqueIds.length === 0) return map;

  const db = getDb();
  const chunkSize = 100;
  for (let i = 0; i < uniqueIds.length; i += chunkSize) {
    const slice = uniqueIds.slice(i, i + chunkSize);
    const refs = slice.map((id) => db.collection(collectionName).doc(id));
    const snaps = await db.getAll(...refs);
    for (const snap of snaps) {
      if (snap.exists) {
        let doc = serializeDoc(snap);
        if (collectionName === COLLECTIONS.USERS) {
          doc = stripSensitiveUserFields(doc);
        }
        if (projection) {
          doc = pickFields(doc, projection);
        }
        map.set(snap.id, doc);
      }
    }
  }
  return map;
};

/**
 * Populate a reference field on an array of docs (or a single doc) using batched reads.
 * If the target document doesn't exist, keeps the original ID value or sets null.
 */
const populateField = async (docsOrDoc, field, collectionName, projection = null) => {
  const isSingle = !Array.isArray(docsOrDoc);
  const docs = isSingle ? (docsOrDoc ? [docsOrDoc] : []) : docsOrDoc;
  if (docs.length === 0) return docsOrDoc;

  const ids = docs
    .map((doc) => {
      const val = doc?.[field];
      if (!val) return null;
      if (typeof val === 'string') return val;
      if (typeof val === 'object') return val._id || val.id || null;
      return null;
    })
    .filter(Boolean);

  const map = await batchGetByIds(collectionName, ids, projection);

  const populated = docs.map((doc) => {
    if (!doc) return doc;
    const rawVal = doc[field];
    const id = typeof rawVal === 'string' ? rawVal : rawVal?._id || rawVal?.id || null;
    if (!id) return doc;
    const found = map.get(id);
    if (!found) return { ...doc, [field]: null };
    return { ...doc, [field]: found };
  });

  return isSingle ? populated[0] : populated;
};

const matchesSearch = (doc, searchTerm, fields) => {
  if (!searchTerm || !searchTerm.trim()) return true;
  const needle = searchTerm.trim().toLowerCase();
  return fields.some((field) => {
    const val = getNestedValue(doc, field);
    if (typeof val === 'string') {
      return val.toLowerCase().includes(needle);
    }
    return false;
  });
};

const sortDocs = (docs, field = 'createdAt', direction = 'desc') => {
  const multiplier = direction === 'asc' ? 1 : -1;
  return [...docs].sort((a, b) => {
    const valA = getNestedValue(a, field);
    const valB = getNestedValue(b, field);

    if (valA == null && valB == null) return 0;
    if (valA == null) return 1;
    if (valB == null) return -1;

    if (valA instanceof Date || valB instanceof Date) {
      const tA = toDate(valA)?.getTime() || 0;
      const tB = toDate(valB)?.getTime() || 0;
      return (tA - tB) * multiplier;
    }
    if (typeof valA === 'number' && typeof valB === 'number') {
      return (valA - valB) * multiplier;
    }
    return String(valA).localeCompare(String(valB)) * multiplier;
  });
};

const paginateDocs = (docs, page = 1, limit = 20) => {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(200, parseInt(limit, 10) || 20));
  const total = docs.length;
  const skip = (pageNum - 1) * limitNum;
  const items = docs.slice(skip, skip + limitNum);
  return {
    items,
    count: items.length,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum) || 1,
  };
};

const getAllDocs = async (collectionName, whereClauses = []) => {
  const db = getDb();
  let query = db.collection(collectionName);
  for (const [field, op, val] of whereClauses) {
    query = query.where(field, op, val);
  }
  const snapshot = await query.get();
  return snapshot.docs.map((snap) => serializeDoc(snap));
};

const deleteSubcollection = async (docRef, subcollectionName) => {
  const db = getDb();
  const snap = await docRef.collection(subcollectionName).get();
  if (snap.empty) return;
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = db.batch();
    snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
};

const deleteCollection = async (collectionName) => {
  const db = getDb();
  const snapshot = await db.collection(collectionName).get();
  if (snapshot.empty) return;

  if (collectionName === COLLECTIONS.USERS) {
    for (const docSnap of snapshot.docs) {
      await deleteSubcollection(docSnap.ref, COLLECTIONS.GOV_ID_CHUNKS);
    }
  }

  for (let i = 0; i < snapshot.docs.length; i += 400) {
    const batch = db.batch();
    snapshot.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
};

const createAppError = (message, statusCode = 400) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

module.exports = {
  COLLECTIONS,
  FieldValue,
  Timestamp,
  isValidId,
  toDate,
  convertTimestamps,
  serializeDoc,
  getNestedValue,
  setNestedValue,
  pickFields,
  stripSensitiveUserFields,
  batchGetByIds,
  populateField,
  matchesSearch,
  sortDocs,
  paginateDocs,
  getAllDocs,
  deleteSubcollection,
  deleteCollection,
  createAppError,
};
