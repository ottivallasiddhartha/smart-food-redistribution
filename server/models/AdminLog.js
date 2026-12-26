const { getDb } = require('../config/firebase');
const {
  COLLECTIONS,
  getAllDocs,
  deleteCollection,
} = require('../config/firestoreHelpers');

const COLLECTION = COLLECTIONS.ADMIN_LOGS;

const create = async (input) => {
  const now = new Date();
  const data = {
    admin: input.admin,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId ? String(input.targetId) : '',
    description: String(input.description || ''),
    ipAddress: input.ipAddress || '127.0.0.1',
    createdAt: input.createdAt || now,
    updatedAt: now,
  };

  const ref = getDb().collection(COLLECTION).doc();
  await ref.set(data);
  return { ...data, _id: ref.id, id: ref.id };
};

const findAll = (whereClauses = []) => getAllDocs(COLLECTION, whereClauses);

const deleteAll = () => deleteCollection(COLLECTION);

module.exports = {
  COLLECTION,
  create,
  findAll,
  deleteAll,
};
