const { getDb } = require('../config/firebase');
const { COLLECTIONS, deleteSubcollection } = require('../config/firestoreHelpers');

const GOVERNMENT_ID_TYPES = [
  'Aadhaar Card',
  'PAN Card',
  'Voter ID',
  'Driving Licence',
  'Passport',
];

const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// 600 KB binary chunks => ~800 KB base64 (safely below Firestore's 1 MiB document limit)
// Works on the FREE Firebase Spark plan without requiring Cloud Storage (Blaze).
const CHUNK_BYTE_SIZE = 600 * 1024;

const hasValidImageSignature = (buffer, mimeType) => {
  if (!Buffer.isBuffer(buffer)) return false;

  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === 'image/png') {
    return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }

  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }

  return false;
};

const saveGovernmentIdDocument = async (userId, buffer) => {
  const db = getDb();
  const userRef = db.collection(COLLECTIONS.USERS).doc(userId);
  const chunksCol = userRef.collection(COLLECTIONS.GOV_ID_CHUNKS);

  // Remove any previously uploaded chunks before saving new document
  await deleteSubcollection(userRef, COLLECTIONS.GOV_ID_CHUNKS);

  const totalChunks = Math.ceil(buffer.length / CHUNK_BYTE_SIZE);
  const batch = db.batch();
  for (let i = 0; i < totalChunks; i++) {
    const slice = buffer.subarray(i * CHUNK_BYTE_SIZE, (i + 1) * CHUNK_BYTE_SIZE);
    const chunkRef = chunksCol.doc(String(i).padStart(4, '0'));
    batch.set(chunkRef, {
      index: i,
      data: slice.toString('base64'),
      createdAt: new Date(),
    });
  }
  await batch.commit();
  return totalChunks;
};

const readGovernmentIdDocument = async (userId) => {
  const db = getDb();
  const chunksSnap = await db
    .collection(COLLECTIONS.USERS)
    .doc(userId)
    .collection(COLLECTIONS.GOV_ID_CHUNKS)
    .get();

  if (chunksSnap.empty) return null;

  const ordered = chunksSnap.docs
    .map((d) => d.data())
    .sort((a, b) => (a.index || 0) - (b.index || 0));

  const buffers = ordered.map((chunk) => Buffer.from(chunk.data, 'base64'));
  return Buffer.concat(buffers);
};

const deleteGovernmentIdDocument = async (userId) => {
  const userRef = getDb().collection(COLLECTIONS.USERS).doc(userId);
  await deleteSubcollection(userRef, COLLECTIONS.GOV_ID_CHUNKS);
};

module.exports = {
  GOVERNMENT_ID_TYPES,
  IMAGE_MIME_TYPES,
  hasValidImageSignature,
  saveGovernmentIdDocument,
  readGovernmentIdDocument,
  deleteGovernmentIdDocument,
};
