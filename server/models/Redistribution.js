const { getDb } = require('../config/firebase');
const {
  COLLECTIONS,
  isValidId,
  toDate,
  serializeDoc,
  getAllDocs,
  deleteCollection,
} = require('../config/firestoreHelpers');

const COLLECTION = COLLECTIONS.REDISTRIBUTIONS;

const generateVerificationCode = () =>
  Math.floor(100000 + Math.random() * 900000).toString();

const create = async (input) => {
  const now = new Date();
  const data = {
    listing: input.listing,
    request: input.request,
    donor: input.donor,
    recipient: input.recipient,
    volunteer: input.volunteer || null,
    quantity: Number(input.quantity),
    unit: input.unit || 'Meals',
    pickupLocation: {
      address: input.pickupLocation?.address || 'Community Center',
      city: input.pickupLocation?.city || 'Metropolis',
      state: input.pickupLocation?.state || 'State',
      zip: input.pickupLocation?.zip || '',
      instructions: input.pickupLocation?.instructions || '',
    },
    scheduledTime: toDate(input.scheduledTime) || now,
    handoverTime: toDate(input.handoverTime) || null,
    status: input.status || 'SCHEDULED',
    donorConfirmed: Boolean(input.donorConfirmed),
    recipientConfirmed: Boolean(input.recipientConfirmed),
    volunteerConfirmed: Boolean(input.volunteerConfirmed),
    verificationNotes: input.verificationNotes || '',
    verificationCode: input.verificationCode || generateVerificationCode(),
    cancellationReason: input.cancellationReason || '',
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
  generateVerificationCode,
  create,
  findById,
  findAll,
  updateById,
  deleteAll,
};
