const { getDb } = require('../config/firebase');
const {
  COLLECTIONS,
  isValidId,
  serializeDoc,
  getAllDocs,
  deleteCollection,
} = require('../config/firestoreHelpers');

const COLLECTION = COLLECTIONS.NOTIFICATIONS;

const create = async (input) => {
  const now = new Date();
  const data = {
    user: input.user,
    title: String(input.title || '').trim(),
    type: input.type,
    message: String(input.message || '').trim(),
    data: input.data || {},
    isRead: Boolean(input.isRead),
    createdAt: input.createdAt || now,
    updatedAt: now,
  };

  const ref = getDb().collection(COLLECTION).doc();
  await ref.set(data);
  return { ...data, _id: ref.id, id: ref.id };
};

const insertMany = async (items) => {
  if (!items || items.length === 0) return [];
  const db = getDb();
  const now = new Date();
  const created = [];
  for (let i = 0; i < items.length; i += 400) {
    const batch = db.batch();
    items.slice(i, i + 400).forEach((input) => {
      const ref = db.collection(COLLECTION).doc();
      const data = {
        user: input.user,
        title: String(input.title || '').trim(),
        type: input.type,
        message: String(input.message || '').trim(),
        data: input.data || {},
        isRead: Boolean(input.isRead),
        createdAt: input.createdAt || now,
        updatedAt: now,
      };
      batch.set(ref, data);
      created.push({ ...data, _id: ref.id, id: ref.id });
    });
    await batch.commit();
  }
  return created;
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

const markAllReadForUser = async (userId) => {
  const db = getDb();
  const docs = await findAll([['user', '==', userId]]);
  const unread = docs.filter((d) => !d.isRead);
  if (unread.length === 0) return 0;

  const now = new Date();
  for (let i = 0; i < unread.length; i += 400) {
    const batch = db.batch();
    unread.slice(i, i + 400).forEach((doc) => {
      batch.update(db.collection(COLLECTION).doc(doc.id), {
        isRead: true,
        updatedAt: now,
      });
    });
    await batch.commit();
  }
  return unread.length;
};

const deleteAll = () => deleteCollection(COLLECTION);

module.exports = {
  COLLECTION,
  create,
  insertMany,
  findById,
  findAll,
  updateById,
  markAllReadForUser,
  deleteAll,
};
