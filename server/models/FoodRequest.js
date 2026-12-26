const { getDb } = require('../config/firebase');
const {
  COLLECTIONS,
  isValidId,
  toDate,
  serializeDoc,
  getAllDocs,
  deleteCollection,
} = require('../config/firestoreHelpers');

const COLLECTION = COLLECTIONS.FOOD_REQUESTS;

const create = async (input) => {
  const now = new Date();
  const data = {
    listing: input.listing,
    recipient: input.recipient,
    donor: input.donor,
    requestedQuantity: Number(input.requestedQuantity),
    message: String(input.message || '').trim().slice(0, 500),
    status: input.status || 'PENDING',
    requestTime: toDate(input.requestTime) || now,
    approvalTime: toDate(input.approvalTime) || null,
    rejectionReason: input.rejectionReason || '',
    rejectionTime: toDate(input.rejectionTime) || null,
    collectionTime: toDate(input.collectionTime) || null,
    completionTime: toDate(input.completionTime) || null,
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

const cancelPendingByListing = async (listingId, reason = 'Listing cancelled by donor') => {
  const db = getDb();
  const items = await findAll([['listing', '==', listingId]]);
  const pending = items.filter((r) => r.status === 'PENDING');
  if (pending.length === 0) return 0;

  const now = new Date();
  for (let i = 0; i < pending.length; i += 400) {
    const batch = db.batch();
    pending.slice(i, i + 400).forEach((req) => {
      batch.update(db.collection(COLLECTION).doc(req.id), {
        status: 'CANCELLED',
        rejectionReason: reason,
        updatedAt: now,
      });
    });
    await batch.commit();
  }
  return pending.length;
};

const deleteAll = () => deleteCollection(COLLECTION);

module.exports = {
  COLLECTION,
  create,
  findById,
  findAll,
  updateById,
  cancelPendingByListing,
  deleteAll,
};
