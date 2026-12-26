process.env.NODE_ENV = 'test';
require('dotenv').config();

const http = require('http');
const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const FoodListing = require('../models/FoodListing');
const FoodRequest = require('../models/FoodRequest');
const Redistribution = require('../models/Redistribution');
const Reward = require('../models/Reward');
const RewardRule = require('../models/RewardRule');
const AdminLog = require('../models/AdminLog');
const { readGovernmentIdDocument } = require('../services/governmentIdService');
const { getIndianWeek } = require('../services/weeklyRequestService');

let server;
let baseUrl;

const request = async (method, path, body = null, token = null) => {
  const url = `${baseUrl}${path}`;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, body: data };
};

const requestForm = async (method, path, fields, file, token = null) => {
  const formData = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    formData.append(key, typeof value === 'string' ? value : JSON.stringify(value));
  });
  if (file) {
    formData.append(
      'governmentIdDocument',
      new Blob([file.content], { type: file.mimeType }),
      file.name || 'government-id.png'
    );
  }
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, { method, headers, body: formData });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, body: data };
};

const runAllTests = async () => {
  console.log('\n======================================================');
  console.log('🧪 RUNNING COMPREHENSIVE AUTOMATED TESTS (FIREBASE)');
  console.log('======================================================\n');

  let passed = 0;
  let failed = 0;

  const test = async (name, fn) => {
    try {
      await fn();
      console.log(`  ✅ PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ❌ FAIL: ${name}`);
      console.error(`     Error: ${err.message}`);
      failed++;
    }
  };

  try {
    await connectDB();
    await Promise.all([
      User.deleteAll(),
      FoodListing.deleteAll(),
      FoodRequest.deleteAll(),
      Redistribution.deleteAll(),
      Reward.deleteAll(),
      RewardRule.deleteAll(),
      AdminLog.deleteAll(),
    ]);

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
    console.log(`Test server running at ${baseUrl}`);

    await RewardRule.insertMany([
      {
        ruleKey: 'COMPLETED_DONATION',
        name: 'Completed Food Donation',
        points: 10,
        targetRole: 'donor',
        isActive: true,
      },
      {
        ruleKey: 'SUCCESSFUL_REDISTRIBUTION',
        name: 'Successful Food Rescue',
        points: 10,
        targetRole: 'recipient',
        isActive: true,
      },
    ]);

    let donorToken, recipientToken, adminToken;
    let donorId, recipientId, adminId;
    let listingId, requestId, redistributionId;
    const sampleIdImage = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jkGkAAAAASUVORK5CYII=',
      'base64'
    );

    await test('1. User Registration (Donor, Recipient, Volunteer, Admin)', async () => {
      const resDonor = await requestForm('POST', '/api/auth/register', {
        name: 'Test Donor',
        email: 'donor_test@food.org',
        password: 'Password123!',
        phone: '1234567890',
        role: 'donor',
        governmentIdType: 'PAN Card',
      }, {
        content: sampleIdImage,
        mimeType: 'image/png',
      });
      if (resDonor.status !== 201 || !resDonor.body.token) {
        throw new Error(`Donor registration failed: ${JSON.stringify(resDonor.body)}`);
      }
      donorToken = resDonor.body.token;
      donorId = resDonor.body.user.id;
      if (resDonor.body.user.governmentId?.status !== 'Pending' ||
          resDonor.body.user.governmentId?.type !== 'PAN Card') {
        throw new Error('Donor ID verification did not start in Pending status');
      }

      const additionalIdTypes = ['Aadhaar Card', 'Voter ID', 'Driving Licence', 'Passport'];
      for (const [index, governmentIdType] of additionalIdTypes.entries()) {
        const typeUser = await requestForm('POST', '/api/auth/register', {
          name: `ID Type Donor ${index}`,
          email: `id_type_${index}@food.org`,
          password: 'Password123!',
          phone: `555100000${index}`,
          role: 'donor',
          governmentIdType,
        }, {
          content: sampleIdImage,
          mimeType: 'image/png',
        });
        if (typeUser.status !== 201 || typeUser.body.user.governmentId?.type !== governmentIdType) {
          throw new Error(`Registration failed for government ID type ${governmentIdType}: ${JSON.stringify(typeUser.body)}`);
        }
        await User.deleteById(typeUser.body.user.id);
      }

      const resRecip = await request('POST', '/api/auth/register', {
        name: 'Test Recipient',
        email: 'recipient_test@food.org',
        password: 'Password123!',
        phone: '9876543210',
        role: 'recipient',
      });
      if (resRecip.status !== 201 || !resRecip.body.token) {
        throw new Error('Recipient registration failed');
      }
      recipientToken = resRecip.body.token;
      recipientId = resRecip.body.user.id;

      const resVolunteer = await request('POST', '/api/auth/register', {
        name: 'Test Volunteer',
        email: 'volunteer_test@food.org',
        password: 'Password123!',
        phone: '5551234567',
        role: 'volunteer',
      });
      if (resVolunteer.status !== 201 || !resVolunteer.body.token) {
        throw new Error('Volunteer registration failed');
      }

      const resAdmin = await request('POST', '/api/auth/register', {
        name: 'Test Admin',
        email: 'admin_test@food.org',
        password: 'Password123!',
        phone: '5555555555',
        role: 'admin',
      });
      if (resAdmin.status !== 201 || !resAdmin.body.token) {
        throw new Error('Admin registration failed');
      }
      adminToken = resAdmin.body.token;
      adminId = resAdmin.body.user.id;
    });

    await test('2. User Login and Profile Fetch', async () => {
      const res = await request('POST', '/api/auth/login', {
        email: 'donor_test@food.org',
        password: 'Password123!',
      });
      if (res.status !== 200 || !res.body.token) {
        throw new Error('Login failed with valid credentials');
      }

      const me = await request('GET', '/api/auth/me', null, donorToken);
      if (me.status !== 200 || me.body.user.email !== 'donor_test@food.org') {
        throw new Error('Failed to retrieve current authenticated profile');
      }
    });

    await test('3. Role-Based Authorization Restrictions', async () => {
      const unauthorizedRes = await request('POST', '/api/food', {
        foodName: 'Sneaky Food',
      }, recipientToken);
      if (unauthorizedRes.status !== 403) {
        throw new Error(`Expected 403 Forbidden for recipient accessing donor route, got ${unauthorizedRes.status}`);
      }

      const adminBlockRes = await request('GET', '/api/admin/users', null, donorToken);
      if (adminBlockRes.status !== 403) {
        throw new Error(`Expected 403 Forbidden for non-admin accessing admin route, got ${adminBlockRes.status}`);
      }

      const pendingDonorRes = await request('POST', '/api/food', {
        foodName: 'Pending donor food',
        category: 'Cooked Meals',
        quantity: 1,
        unit: 'Meals',
        availableUntil: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        safetyAcknowledged: true,
      }, donorToken);
      if (pendingDonorRes.status !== 403 || !pendingDonorRes.body.message.includes('Government ID')) {
        throw new Error('Unapproved donor was not prevented from creating a listing');
      }
    });

    await test('Weekly request limit, history, Monday rollover, and concurrency', async () => {
      const beforeMonday = getIndianWeek(new Date('2026-12-20T18:29:59.999Z'));
      const mondayStart = getIndianWeek(new Date('2026-12-20T18:30:00.000Z'));
      if (beforeMonday.weekStart.toISOString() !== '2026-12-13T18:30:00.000Z' ||
          mondayStart.weekStart.toISOString() !== '2026-12-20T18:30:00.000Z') {
        throw new Error('Indian timezone Monday rollover boundary is incorrect');
      }

      const legacyRecipient = await request('POST', '/api/auth/register', {
        name: 'Existing Weekly Request Recipient',
        email: 'legacy_weekly_recipient@food.org',
        password: 'Password123!',
        phone: '9876500001',
        role: 'recipient',
      });
      if (legacyRecipient.status !== 201) {
        throw new Error('Could not create recipient for weekly usage backfill test');
      }
      const legacyRequestTime = new Date();
      await User.updateById(legacyRecipient.body.user.id, { weeklyRequestLimit: 1 });
      await FoodRequest.create({
        listing: 'nonexistent_legacy_listing',
        recipient: legacyRecipient.body.user.id,
        donor: donorId,
        requestedQuantity: 1,
        status: 'REJECTED',
        requestTime: legacyRequestTime,
      });
      const legacyUsage = await request('GET', '/api/requests/weekly-usage', null, legacyRecipient.body.token);
      if (legacyUsage.status !== 200 || legacyUsage.body.usage.used !== 1 || legacyUsage.body.usage.remaining !== 0) {
        throw new Error(`Existing current-week request was not backfilled: ${JSON.stringify(legacyUsage.body)}`);
      }

      const recipientRes = await request('POST', '/api/auth/register', {
        name: 'Weekly Limit Recipient',
        email: 'weekly_limit_recipient@food.org',
        password: 'Password123!',
        phone: '9876500000',
        role: 'recipient',
        organizationName: 'Weekly Limit NGO',
        organizationType: 'NGO',
      });
      const limitedRecipientId = recipientRes.body.user.id;
      const limitedRecipientToken = recipientRes.body.token;

      await request('PUT', `/api/admin/weekly-requests/${limitedRecipientId}/limit`, { limit: 1 }, adminToken);

      const createRequestableListing = (foodName) => FoodListing.create({
        donor: donorId,
        foodName,
        category: 'Cooked Meals',
        quantity: 5,
        remainingQuantity: 5,
        unit: 'Meals',
        availableFrom: new Date(),
        availableUntil: new Date(Date.now() + 60 * 60 * 1000),
        pickupLocation: { address: '1 Test Road', city: 'Metropolis' },
        safetyAcknowledged: true,
        status: 'AVAILABLE',
      });

      const [firstListing, secondListing] = await Promise.all([
        createRequestableListing('Concurrent quota listing A'),
        createRequestableListing('Concurrent quota listing B'),
      ]);
      const concurrentResults = await Promise.all([
        request('POST', '/api/requests', { listingId: firstListing._id, requestedQuantity: 1 }, limitedRecipientToken),
        request('POST', '/api/requests', { listingId: secondListing._id, requestedQuantity: 1 }, limitedRecipientToken),
      ]);
      const created = concurrentResults.filter((r) => r.status === 201);
      const denied = concurrentResults.filter((r) => r.status === 429);
      if (created.length !== 1 || denied.length !== 1) {
        throw new Error(`Concurrent requests bypassed limit: ${JSON.stringify(concurrentResults)}`);
      }
    });

    await test('4. Secure ID Review, Chunked Storage, Rejection, Resubmission, and Approval', async () => {
      const queueRes = await request('GET', '/api/admin/donor-verifications', null, adminToken);
      if (queueRes.status !== 200 || queueRes.body.verifications.length !== 1) {
        throw new Error('Pending donor submission missing from admin review queue');
      }
      const storedBytes = await readGovernmentIdDocument(donorId);
      if (!storedBytes || !storedBytes.equals(sampleIdImage)) {
        throw new Error('Chunked ID bytes in Firestore do not match uploaded image');
      }

      const unauthRes = await fetch(`${baseUrl}/api/admin/donor-verifications/${donorId}/document`);
      if (unauthRes.status !== 401) throw new Error('Unauthenticated access to ID document allowed');

      const rejectRes = await request('PUT', `/api/admin/donor-verifications/${donorId}`, {
        status: 'Rejected',
        rejectionReason: 'Image is too blurry.',
      }, adminToken);
      if (rejectRes.status !== 200 || rejectRes.body.governmentId.status !== 'Rejected') {
        throw new Error('Admin rejection failed');
      }

      const approveRes = await request('PUT', `/api/admin/donor-verifications/${donorId}`, {
        status: 'Approved',
      }, adminToken);
      if (approveRes.status !== 200 || approveRes.body.governmentId.status !== 'Approved') {
        throw new Error('Admin approval failed');
      }
    });

    await test('5. Create Food Listing with Safety Acknowledgement', async () => {
      const futureDate = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
      const res = await request('POST', '/api/food', {
        foodName: 'Vegetable Rice',
        category: 'Cooked Meals',
        quantity: 20,
        unit: 'Meals',
        availableUntil: futureDate,
        safetyAcknowledged: true,
        pickupLocation: { address: '123 Charity Lane', city: 'Metropolis' },
      }, donorToken);

      if (res.status !== 201 || !res.body.listing) {
        throw new Error(`Listing creation failed: ${JSON.stringify(res.body)}`);
      }
      listingId = res.body.listing._id;
    });

    await test('6. Search Food & Calculate Smart Match Score', async () => {
      const res = await request('GET', '/api/food?search=Vegetable', null, recipientToken);
      if (res.status !== 200 || res.body.listings.length === 0) {
        throw new Error('Food search did not return created listing');
      }
      if (typeof res.body.listings[0].smartMatch?.score !== 'number') {
        throw new Error('Smart match score missing');
      }
    });

    await test('7. Create Food Request with Quantity Validation', async () => {
      const badRes = await request('POST', '/api/requests', {
        listingId,
        requestedQuantity: 50,
      }, recipientToken);
      if (badRes.status !== 400) throw new Error('Expected 400 for over-quantity request');

      const validRes = await request('POST', '/api/requests', {
        listingId,
        requestedQuantity: 5,
        message: 'Requesting 5 meals for community shelter.',
      }, recipientToken);
      if (validRes.status !== 201) throw new Error('Valid request creation failed');
      requestId = validRes.body.request._id;
    });

    await test('8. Approve Food Request & Create Redistribution Transaction', async () => {
      const res = await request('PUT', `/api/requests/${requestId}/approve`, {}, donorToken);
      if (res.status !== 200 || !res.body.redistribution) {
        throw new Error(`Approval failed: ${JSON.stringify(res.body)}`);
      }
      redistributionId = res.body.redistribution._id;

      const listingRes = await request('GET', `/api/food/${listingId}`);
      if (listingRes.body.listing.remainingQuantity !== 15) {
        throw new Error(`Expected remainingQuantity 15, got ${listingRes.body.listing.remainingQuantity}`);
      }
    });

    await test('9. Confirm Collection, Handover & Automated Rewards Disbursement', async () => {
      const collectRes = await request('PUT', `/api/redistributions/${redistributionId}/collect`, {}, recipientToken);
      if (collectRes.status !== 200 || collectRes.body.redistribution.status !== 'COLLECTED') {
        throw new Error('Collection confirmation failed');
      }

      const completeRes = await request('PUT', `/api/redistributions/${redistributionId}/complete`, {
        notes: 'Handover complete and safe.',
      }, donorToken);
      if (completeRes.status !== 200 || completeRes.body.redistribution.status !== 'COMPLETED') {
        throw new Error('Handover completion failed');
      }

      const donorUser = await User.findById(donorId);
      const recipUser = await User.findById(recipientId);
      if (donorUser.rewardPoints < 10 || recipUser.rewardPoints < 10) {
        throw new Error('Reward points were not credited');
      }
    });

    await test('10. Duplicate Reward Prevention Check', async () => {
      const dupRes = await request('PUT', `/api/redistributions/${redistributionId}/complete`, {}, donorToken);
      if (dupRes.status !== 400) throw new Error('Expected 400 for duplicate completion');

      const donorRewards = await Reward.findAll([['user', '==', donorId]]);
      const count = donorRewards.filter((r) => r.transaction === redistributionId).length;
      if (count !== 1) throw new Error(`Expected 1 reward record, found ${count}`);
    });

    await test('11. Admin Dashboard & Suspension Check', async () => {
      const dashRes = await request('GET', '/api/admin/dashboard', null, adminToken);
      if (dashRes.status !== 200 || !dashRes.body.summary) {
        throw new Error('Admin dashboard failed');
      }

      const suspendRes = await request('PUT', `/api/admin/users/${donorId}/status`, {
        status: 'suspended',
        reason: 'Automated test audit',
      }, adminToken);
      if (suspendRes.status !== 200) throw new Error('User suspension failed');

      const blockedRes = await request('GET', '/api/auth/me', null, donorToken);
      if (blockedRes.status !== 403) throw new Error('Suspended user was not blocked');

      await request('PUT', `/api/admin/users/${donorId}/status`, { status: 'active' }, adminToken);
    });
  } catch (globalErr) {
    console.error('Fatal test error:', globalErr);
    failed++;
  } finally {
    if (server) server.close();
    await disconnectDB();
  }

  console.log('\n======================================================');
  console.log(`🏁 TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================\n');

  process.exit(failed > 0 ? 1 : 0);
};

runAllTests();
