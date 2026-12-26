const { getDb } = require('../config/firebase');
const {
  COLLECTIONS,
  serializeDoc,
  deleteCollection,
} = require('../config/firestoreHelpers');

const COLLECTION = COLLECTIONS.SYSTEM_SETTINGS;

const DEFAULT_SETTINGS = {
  key: 'global_config',
  platformName: 'Smart Food Redistribution & Reward System',
  matchingWeights: {
    availability: 30,
    location: 25,
    quantity: 20,
    category: 15,
    timing: 10,
  },
  allowPublicRegistration: true,
  autoApproveVerifiedDonors: false,
  supportEmail: 'support@smartfood.org',
};

const getByKey = async (key = 'global_config') => {
  const snap = await getDb().collection(COLLECTION).doc(key).get();
  return serializeDoc(snap);
};

const upsert = async (key = 'global_config', input = {}) => {
  const now = new Date();
  const ref = getDb().collection(COLLECTION).doc(key);
  const snap = await ref.get();
  const existing = snap.exists ? snap.data() : DEFAULT_SETTINGS;

  const data = {
    ...DEFAULT_SETTINGS,
    ...existing,
    ...input,
    key,
    matchingWeights: {
      ...DEFAULT_SETTINGS.matchingWeights,
      ...(existing.matchingWeights || {}),
      ...(input.matchingWeights || {}),
    },
    createdAt: existing.createdAt || now,
    updatedAt: now,
  };

  await ref.set(data);
  return { ...data, _id: key, id: key };
};

const deleteAll = () => deleteCollection(COLLECTION);

module.exports = {
  COLLECTION,
  DEFAULT_SETTINGS,
  getByKey,
  upsert,
  deleteAll,
};
