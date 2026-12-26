require('dotenv').config();
const app = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
const User = require('./models/User');
const seedDatabase = require('./seed/seed');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    // Auto-seed if Firestore users collection is empty for instant demo setup
    const userCount = await User.count();
    if (userCount === 0) {
      console.log('🌱 Database is empty. Auto-seeding demonstration data into Firebase Firestore...');
      await seedDatabase();
    }

    const server = app.listen(PORT, () => {
      console.log(`====================================================`);
      console.log(`🚀 Smart Food Redistribution Server running on port ${PORT}`);
      console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🌐 Base URL: http://localhost:${PORT}`);
      console.log(`🔥 Database: Firebase Cloud Firestore`);
      console.log(`====================================================`);
    });

    const shutdown = async (signal) => {
      console.log(`\nReceived ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        console.log('Server process terminated.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
