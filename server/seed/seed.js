require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../config/db');

const User = require('../models/User');
const FoodListing = require('../models/FoodListing');
const FoodRequest = require('../models/FoodRequest');
const Redistribution = require('../models/Redistribution');
const Reward = require('../models/Reward');
const RewardRule = require('../models/RewardRule');
const Notification = require('../models/Notification');
const AdminLog = require('../models/AdminLog');
const SystemSetting = require('../models/SystemSetting');

const DEMO_PASSWORD = 'DemoPassword123!';

const seedDatabase = async () => {
  try {
    console.log('🌱 Starting Database Seeding (Demo Environment)...');
    await connectDB();

    // Clear existing collections
    await User.deleteMany({});
    await FoodListing.deleteMany({});
    await FoodRequest.deleteMany({});
    await Redistribution.deleteMany({});
    await Reward.deleteMany({});
    await RewardRule.deleteMany({});
    await Notification.deleteMany({});
    await AdminLog.deleteMany({});
    await SystemSetting.deleteMany({});

    console.log('🧹 Cleaned existing database collections.');

    // 1. Initialize System Settings
    const systemSetting = await SystemSetting.create({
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
      supportEmail: 'support@smartfood.demo',
    });
    console.log('⚙️ System settings initialized.');

    // 2. Initialize Reward Rules
    const rules = await RewardRule.insertMany([
      {
        ruleKey: 'COMPLETED_DONATION',
        name: 'Completed Food Donation',
        description: 'Awarded to donor upon verified completion of surplus food redistribution.',
        points: 10,
        targetRole: 'donor',
        isActive: true,
        isSystemDefault: true,
      },
      {
        ruleKey: 'SUCCESSFUL_REDISTRIBUTION',
        name: 'Successful Food Rescue',
        description: 'Awarded to verified recipient upon confirmed collection of surplus food.',
        points: 10,
        targetRole: 'recipient',
        isActive: true,
        isSystemDefault: true,
      },
      {
        ruleKey: 'VOLUNTEER_SUPPORT',
        name: 'Volunteer Handover Support',
        description: 'Awarded to community volunteer for assisting pickup & delivery coordination.',
        points: 5,
        targetRole: 'volunteer',
        isActive: true,
        isSystemDefault: true,
      },
      {
        ruleKey: 'MILESTONE_100',
        name: 'Century Sustainability Milestone',
        description: 'Bonus awarded when reaching 100 verified impact points.',
        points: 25,
        targetRole: 'all',
        isActive: true,
        isSystemDefault: true,
      },
    ]);
    console.log(`🎁 Seeded ${rules.length} configurable reward rules.`);

    // 3. Create Demo Users (password will be hashed by pre-save hook)
    const admin = await User.create({
      name: 'System Administrator (Demo)',
      email: 'admin@example.com',
      password: DEMO_PASSWORD,
      phone: '+1 (555) 010-0001',
      role: 'admin',
      status: 'active',
      organizationName: 'Smart Food Authority',
      organizationType: 'NGO',
      rewardPoints: 100,
      address: {
        street: '100 Government Plaza',
        city: 'Metropolis',
        state: 'State',
        zip: '10001',
        coordinates: { lat: 28.6139, lng: 77.2090 },
      },
    });

    const donor = await User.create({
      name: 'City Harvest Caterers (Demo Donor)',
      email: 'donor@example.com',
      password: DEMO_PASSWORD,
      phone: '+1 (555) 010-0002',
      role: 'donor',
      status: 'active',
      organizationName: 'City Harvest Catering Co.',
      organizationType: 'Caterer',
      rewardPoints: 40,
      address: {
        street: '42 Culinary Way',
        city: 'Metropolis',
        state: 'State',
        zip: '10002',
        coordinates: { lat: 28.6150, lng: 77.2100 },
      },
    });

    const recipient = await User.create({
      name: 'Hope Community Shelter (Demo Recipient)',
      email: 'recipient@example.com',
      password: DEMO_PASSWORD,
      phone: '+1 (555) 010-0003',
      role: 'recipient',
      status: 'active',
      organizationName: 'Hope Community Care',
      organizationType: 'Shelter',
      rewardPoints: 20,
      preferences: {
        preferredCategories: ['Cooked Meals', 'Vegetables', 'Groceries'],
        maxDistanceKm: 15,
      },
      address: {
        street: '88 Sanctuary Road',
        city: 'Metropolis',
        state: 'State',
        zip: '10003',
        coordinates: { lat: 28.6200, lng: 77.2150 },
      },
    });

    const volunteer = await User.create({
      name: 'Eco Courier Alex (Demo Volunteer)',
      email: 'volunteer@example.com',
      password: DEMO_PASSWORD,
      phone: '+1 (555) 010-0004',
      role: 'volunteer',
      status: 'active',
      organizationName: 'Green Dispatch Collective',
      organizationType: 'Other',
      rewardPoints: 15,
      address: {
        street: '12 Transit Avenue',
        city: 'Metropolis',
        state: 'State',
        zip: '10004',
        coordinates: { lat: 28.6140, lng: 77.2120 },
      },
    });

    console.log('👥 Seeded 4 primary demo users:');
    console.log('   - Admin:      admin@example.com');
    console.log('   - Donor:      donor@example.com');
    console.log('   - Recipient:  recipient@example.com');
    console.log('   - Volunteer:  volunteer@example.com');
    console.log(`   - Default Password: ${DEMO_PASSWORD}`);

    // 4. Create Food Listings
    const now = new Date();
    const listing1 = await FoodListing.create({
      donor: donor._id,
      foodName: 'Vegetable Rice & Lentil Curry',
      category: 'Cooked Meals',
      description: 'Hot, freshly cooked steamed vegetable basmati rice with flavorful lentil curry from our lunch catering banquet. Hygienically packed in insulated warmers.',
      quantity: 20,
      remainingQuantity: 20,
      unit: 'Meals',
      preparationDateTime: new Date(now.getTime() - 1 * 60 * 60 * 1000), // 1 hour ago
      availableFrom: now,
      availableUntil: new Date(now.getTime() + 8 * 60 * 60 * 1000), // 8 hours from now
      pickupLocation: {
        address: '42 Culinary Way, Kitchen Loading Bay B',
        city: 'Metropolis',
        state: 'State',
        zip: '10002',
        instructions: 'Enter through Service Gate 2 and ring the kitchen doorbell.',
        coordinates: { lat: 28.6150, lng: 77.2100 },
      },
      foodCondition: 'Freshly Prepared',
      image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
      safetyAcknowledged: true,
      dietaryInfo: { isVegetarian: true, isVegan: true, allergens: [] },
      status: 'AVAILABLE',
    });

    const listing2 = await FoodListing.create({
      donor: donor._id,
      foodName: 'Fresh Organic Farm Spinach & Tomatoes',
      category: 'Vegetables',
      description: 'Crisp green organic spinach bundles and ripe vine tomatoes from morning market surplus. High nutritional value.',
      quantity: 15,
      remainingQuantity: 15,
      unit: 'kg',
      preparationDateTime: new Date(now.getTime() - 4 * 60 * 60 * 1000),
      availableFrom: now,
      availableUntil: new Date(now.getTime() + 24 * 60 * 60 * 1000), // 24 hours
      pickupLocation: {
        address: '42 Culinary Way',
        city: 'Metropolis',
        state: 'State',
        zip: '10002',
        instructions: 'Cold storage unit 3.',
        coordinates: { lat: 28.6150, lng: 77.2100 },
      },
      foodCondition: 'Good Condition',
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
      safetyAcknowledged: true,
      dietaryInfo: { isVegetarian: true, isVegan: true, allergens: [] },
      status: 'AVAILABLE',
    });

    const listing3 = await FoodListing.create({
      donor: donor._id,
      foodName: 'Artisan Sourdough & Multigrain Loaves',
      category: 'Bakery',
      description: 'Baked this morning. Surplus loaves sealed in food-grade bakery bags. Crisp crust and soft crumb.',
      quantity: 12,
      remainingQuantity: 12,
      unit: 'Boxes',
      preparationDateTime: new Date(now.getTime() - 3 * 60 * 60 * 1000),
      availableFrom: now,
      availableUntil: new Date(now.getTime() + 16 * 60 * 60 * 1000),
      pickupLocation: {
        address: '42 Culinary Way',
        city: 'Metropolis',
        state: 'State',
        zip: '10002',
        instructions: 'Bakery counter side entrance.',
        coordinates: { lat: 28.6150, lng: 77.2100 },
      },
      foodCondition: 'Sealed / Packaged',
      image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
      safetyAcknowledged: true,
      dietaryInfo: { isVegetarian: true, isVegan: false, allergens: ['Gluten'] },
      status: 'AVAILABLE',
    });

    // Listing 4: Sample Completed Redistribution for historical charts
    const listingPast = await FoodListing.create({
      donor: donor._id,
      foodName: 'Mixed Fruit Salad & Orange Juice',
      category: 'Fruits',
      description: 'Chilled fruit salad portions and freshly squeezed juices from morning conference event.',
      quantity: 25,
      remainingQuantity: 0,
      unit: 'Portions',
      preparationDateTime: new Date(now.getTime() - 48 * 60 * 60 * 1000),
      availableFrom: new Date(now.getTime() - 48 * 60 * 60 * 1000),
      availableUntil: new Date(now.getTime() - 24 * 60 * 60 * 1000),
      pickupLocation: {
        address: '42 Culinary Way',
        city: 'Metropolis',
        state: 'State',
        zip: '10002',
        instructions: 'Event hall rear dock.',
        coordinates: { lat: 28.6150, lng: 77.2100 },
      },
      foodCondition: 'Good Condition',
      image: 'https://images.unsplash.com/photo-1519996529931-28324d5a630e?auto=format&fit=crop&w=800&q=80',
      safetyAcknowledged: true,
      status: 'COMPLETED',
    });

    console.log('🍲 Seeded sample food listings.');

    // 5. Create Sample Request & Completed Redistribution
    const pastRequest = await FoodRequest.create({
      listing: listingPast._id,
      recipient: recipient._id,
      donor: donor._id,
      requestedQuantity: 25,
      message: 'Urgent need for community shelter dinner service.',
      status: 'COMPLETED',
      requestTime: new Date(now.getTime() - 36 * 60 * 60 * 1000),
      approvalTime: new Date(now.getTime() - 34 * 60 * 60 * 1000),
      collectionTime: new Date(now.getTime() - 30 * 60 * 60 * 1000),
      completionTime: new Date(now.getTime() - 28 * 60 * 60 * 1000),
    });

    const pastRedistribution = await Redistribution.create({
      listing: listingPast._id,
      request: pastRequest._id,
      donor: donor._id,
      recipient: recipient._id,
      volunteer: volunteer._id,
      quantity: 25,
      unit: 'Portions',
      pickupLocation: listingPast.pickupLocation,
      scheduledTime: new Date(now.getTime() - 32 * 60 * 60 * 1000),
      handoverTime: new Date(now.getTime() - 28 * 60 * 60 * 1000),
      status: 'COMPLETED',
      donorConfirmed: true,
      recipientConfirmed: true,
      volunteerConfirmed: true,
      verificationCode: '482910',
      verificationNotes: 'Handover verified and verified safe delivery by Alex.',
    });

    // 6. Create Seed Rewards for completed item
    const donorReward = await Reward.create({
      user: donor._id,
      points: 10,
      reason: 'Completed food donation redistribution (25 Portions of Mixed Fruit Salad)',
      ruleKey: 'COMPLETED_DONATION',
      transaction: pastRedistribution._id,
      status: 'AWARDED',
      verifiedAt: new Date(now.getTime() - 28 * 60 * 60 * 1000),
    });

    const recipientReward = await Reward.create({
      user: recipient._id,
      points: 10,
      reason: 'Verified food collection (25 Portions)',
      ruleKey: 'SUCCESSFUL_REDISTRIBUTION',
      transaction: pastRedistribution._id,
      status: 'AWARDED',
      verifiedAt: new Date(now.getTime() - 28 * 60 * 60 * 1000),
    });

    const volunteerReward = await Reward.create({
      user: volunteer._id,
      points: 5,
      reason: 'Supported redistribution pickup & handover',
      ruleKey: 'VOLUNTEER_SUPPORT',
      transaction: pastRedistribution._id,
      status: 'AWARDED',
      verifiedAt: new Date(now.getTime() - 28 * 60 * 60 * 1000),
    });

    console.log('🏆 Seeded sample redistribution and verified reward transactions.');

    // 7. Seed Initial Notifications
    await Notification.create([
      {
        user: recipient._id,
        title: '🍲 Fresh Surplus Available in Your Area',
        type: 'LISTING_MATCH',
        message: 'City Harvest Caterers posted 20 Meals of Vegetable Rice & Lentil Curry.',
        data: { listingId: listing1._id },
        isRead: false,
      },
      {
        user: donor._id,
        title: '🌟 Impact Points Credited',
        type: 'REWARD_AWARDED',
        message: 'You earned +10 reward points for completing the redistribution of Mixed Fruit Salad.',
        data: { rewardId: donorReward._id },
        isRead: true,
      },
    ]);

    // 8. Seed Admin Audit Logs
    await AdminLog.create([
      {
        admin: admin._id,
        action: 'SETTINGS_UPDATED',
        targetType: 'SystemSetting',
        targetId: systemSetting._id.toString(),
        description: 'Initialized global platform matching weights and safety policies.',
        ipAddress: '127.0.0.1',
      },
      {
        admin: admin._id,
        action: 'REWARD_RULE_CREATED',
        targetType: 'RewardRule',
        targetId: rules[0]._id.toString(),
        description: 'Configured standard donation reward rule (10 pts).',
        ipAddress: '127.0.0.1',
      },
    ]);

    console.log('📜 Seeded audit logs and initial notifications.');
    console.log('✅ Demo Database Seed Completed Successfully!');

    if (require.main === module) {
      await disconnectDB();
      process.exit(0);
    }
  } catch (error) {
    console.error('❌ Seeding failed with error:', error);
    if (require.main === module) {
      process.exit(1);
    }
    throw error;
  }
};

if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;
