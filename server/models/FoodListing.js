const { getDb } = require('../config/firebase');
const {
  COLLECTIONS,
  isValidId,
  toDate,
  serializeDoc,
  getAllDocs,
  deleteCollection,
} = require('../config/firestoreHelpers');

const COLLECTION = COLLECTIONS.FOOD_LISTINGS;

const create = async (input) => {
  const now = new Date();
  const quantity = Number(input.quantity);
  const availableUntil = toDate(input.availableUntil);
  let status = input.status || 'AVAILABLE';
  if (availableUntil && now > availableUntil && status === 'AVAILABLE') {
    status = 'EXPIRED';
  }

  const data = {
    donor: input.donor,
    foodName: String(input.foodName || '').trim().slice(0, 120),
    category: input.category,
    description: String(input.description || '').trim().slice(0, 1000),
    quantity,
    remainingQuantity: input.remainingQuantity !== undefined ? Number(input.remainingQuantity) : quantity,
    unit: input.unit,
    preparationDateTime: toDate(input.preparationDateTime) || now,
    availableFrom: toDate(input.availableFrom) || now,
    availableUntil,
    pickupLocation: {
      address: input.pickupLocation?.address || 'Community Center',
      city: input.pickupLocation?.city || 'Metropolis',
      state: input.pickupLocation?.state || 'State',
      zip: input.pickupLocation?.zip || '',
      instructions: input.pickupLocation?.instructions || '',
      coordinates: {
        lat: Number(input.pickupLocation?.coordinates?.lat) || 28.6139,
        lng: Number(input.pickupLocation?.coordinates?.lng) || 77.209,
      },
    },
    foodCondition: input.foodCondition || 'Freshly Prepared',
    image: input.image || '',
    safetyAcknowledged: Boolean(input.safetyAcknowledged),
    dietaryInfo: {
      isVegetarian: input.dietaryInfo?.isVegetarian !== undefined ? Boolean(input.dietaryInfo.isVegetarian) : true,
      isVegan: Boolean(input.dietaryInfo?.isVegan),
      allergens: Array.isArray(input.dietaryInfo?.allergens) ? input.dietaryInfo.allergens : [],
    },
    status,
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
  const payload = { ...updates, updatedAt: new Date() };
  await ref.update(payload);
  return findById(id);
};

const expirePastListings = async () => {
  const db = getDb();
  const now = new Date();
  const candidates = await findAll();
  const toExpire = candidates.filter(
    (item) =>
      ['AVAILABLE', 'REQUESTED'].includes(item.status) &&
      item.availableUntil &&
      toDate(item.availableUntil) < now
  );
  if (toExpire.length === 0) return 0;

  for (let i = 0; i < toExpire.length; i += 400) {
    const batch = db.batch();
    toExpire.slice(i, i + 400).forEach((item) => {
      batch.update(db.collection(COLLECTION).doc(item.id), {
        status: 'EXPIRED',
        updatedAt: now,
      });
    });
    await batch.commit();
  }
  return toExpire.length;
};

const deleteAll = () => deleteCollection(COLLECTION);

module.exports = {
  COLLECTION,
  create,
  findById,
  findAll,
  updateById,
  expirePastListings,
  deleteAll,
};
