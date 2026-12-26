const { initFirebase, getDb, getDbInfo, closeFirebase } = require('./firebase');

let isConnected = false;

const connectDB = async () => {
  try {
    const db = initFirebase();

    // Perform a lightweight connectivity check against Firestore
    if (process.env.NODE_ENV !== 'test' || process.env.FIRESTORE_EMULATOR_HOST) {
      await db.collection('systemSettings').limit(1).get();
    }

    isConnected = true;
    const info = getDbInfo();
    console.log(`✅ Firebase Cloud Firestore Connected [${info.mode}]`);
    return db;
  } catch (error) {
    isConnected = false;
    console.error(`❌ Firebase Firestore Connection Error: ${error.message}`);
    throw error;
  }
};

const disconnectDB = async () => {
  try {
    await closeFirebase();
    isConnected = false;
    console.log('Firebase Firestore connection closed.');
  } catch (error) {
    console.error(`Error closing Firebase Firestore connection: ${error.message}`);
  }
};

const isDbConnected = () => isConnected;

module.exports = {
  connectDB,
  disconnectDB,
  getDb,
  getDbInfo,
  isDbConnected,
};
