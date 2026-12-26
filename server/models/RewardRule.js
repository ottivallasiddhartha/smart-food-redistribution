const { getDb } = require('../config/firebase');
const {
  COLLECTIONS,
  isValidId,
  serializeDoc,
  getAllDocs,
  deleteCollection,
} = require('../config/firestoreHelpers');

const COLLECTION = COLLECTIONS.REWARD_RULES;

const create = async (input) => {
  const now = new Date();
  const data = {
    ruleKey: String(input.ruleKey || '').trim(),
    name: String(input.name || '').trim(),
    description: input.description || '',
    points: Number(input.points),
    targetRole: input.targetRole || 'all',
    isActive: input.isActive !== undefined ? Boolean(input.isActive) : true,
    isSystemDefault: Boolean(input.isSystemDefault),
    createdAt: input.createdAt || now,
    updatedAt: now,
  };

  const ref = getDb().collection(COLLECTION).doc();
  await ref.set(data);
  return { ...data, _id: ref.id, id: ref.id };
};

const insertMany = async (rules) => {
  const db = getDb();
  const now = new Date();
  const batch = db.batch();
  const created = [];
  for (const input of rules) {
    const ref = db.collection(COLLECTION).doc();
    const data = {
      ruleKey: String(input.ruleKey || '').trim(),
      name: String(input.name || '').trim(),
      description: input.description || '',
      points: Number(input.points),
      targetRole: input.targetRole || 'all',
      isActive: input.isActive !== undefined ? Boolean(input.isActive) : true,
      isSystemDefault: Boolean(input.isSystemDefault),
      createdAt: input.createdAt || now,
      updatedAt: now,
    };
    batch.set(ref, data);
    created.push({ ...data, _id: ref.id, id: ref.id });
  }
  await batch.commit();
  return created;
};

const findById = async (id) => {
  if (!isValidId(id)) return null;
  const snap = await getDb().collection(COLLECTION).doc(id).get();
  return serializeDoc(snap);
};

const findByRuleKey = async (ruleKey) => {
  if (!ruleKey) return null;
  const snap = await getDb()
    .collection(COLLECTION)
    .where('ruleKey', '==', String(ruleKey).trim())
    .limit(1)
    .get();
  if (snap.empty) return null;
  return serializeDoc(snap.docs[0]);
};

const findAll = (whereClauses = []) => getAllDocs(COLLECTION, whereClauses);

const updateById = async (id, updates) => {
  if (!isValidId(id)) return null;
  const ref = getDb().collection(COLLECTION).doc(id);
  await ref.update({ ...updates, updatedAt: new Date() });
  return findById(id);
};

const deleteById = async (id) => {
  if (!isValidId(id)) return false;
  await getDb().collection(COLLECTION).doc(id).delete();
  return true;
};

const deleteAll = () => deleteCollection(COLLECTION);

module.exports = {
  COLLECTION,
  create,
  insertMany,
  findById,
  findByRuleKey,
  findAll,
  updateById,
  deleteById,
  deleteAll,
};
