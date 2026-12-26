const { getDb } = require('../config/firebase');
const {
  COLLECTIONS,
  isValidId,
  toDate,
  serializeDoc,
  getAllDocs,
  deleteCollection,
} = require('../config/firestoreHelpers');

const COLLECTION = COLLECTIONS.REWARDS;

const create = async (input) => {
  const now = new Date();
  const data = {
    user: input.user,
    points: Number(input.points),
    reason: String(input.reason || '').trim(),
    ruleKey: input.ruleKey || '',
    transaction: input.transaction || null,
    status: input.status || 'AWARDED',
    verifiedAt: toDate(input.verifiedAt) || now,
    reversalReason: input.reversalReason || '',
    reversedBy: input.reversedBy || null,
    reversedAt: toDate(input.reversedAt) || null,
    createdAt: input.createdAt || now,
    updatedAt: now,
  };

  const ref = getDb().collection(COLLECTION).doc();
  await ref.set(data);
  return { ...data, _id: ref.id, id: ref.id };
};

const findById = async (id) => {
  if (!isValidId(id)) return null;
  const snap = await getDb().collection(COLLECTION).doc(id).get();
  return serializeDoc(snap);
};

const findAll = (whereClauses = []) => getAllDocs(COLLECTION, whereClauses);

const updateById = async (id, updates) => {
  if (!isValidId(id)) return null;
  const ref = getDb().collection(COLLECTION).doc(id);
  await ref.update({ ...updates, updatedAt: new Date() });
  return findById(id);
};

const deleteAll = () => deleteCollection(COLLECTION);

module.exports = {
  COLLECTION,
  create,
  findById,
  findAll,
  updateById,
  deleteAll,
};
