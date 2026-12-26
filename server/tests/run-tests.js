process.env.NODE_ENV = 'test';
require('dotenv').config();

const http = require('http');
const mongoose = require('mongoose');
const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const FoodListing = require('../models/FoodListing');
const FoodRequest = require('../models/FoodRequest');
const Redistribution = require('../models/Redistribution');
const Reward = require('../models/Reward');
const RewardRule = require('../models/RewardRule');
const AdminLog = require('../models/AdminLog');
const { getIndianWeek } = require('../services/weeklyRequestService');

let server;
let baseUrl;

// Simple helper to send JSON HTTP requests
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
  console.log('🧪 RUNNING COMPREHENSIVE AUTOMATED TESTS FOR SMART FOOD');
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
    await User.deleteMany({});
    await FoodListing.deleteMany({});
    await FoodRequest.deleteMany({});
    await Redistribution.deleteMany({});
    await Reward.deleteMany({});
    await RewardRule.deleteMany({});
    await AdminLog.deleteMany({});

    // Start server on dynamic port
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
    console.log(`Test server running at ${baseUrl}`);

    // Create default reward rule
    await RewardRule.create([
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

    // 1. User Registration
    await test('1. User Registration (Donor, Recipient, Admin)', async () => {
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
        await User.deleteOne({ _id: typeUser.body.user.id });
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

    // 2. User Login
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

      const volunteerLogin = await request('POST', '/api/auth/login', {
        email: 'volunteer_test@food.org',
        password: 'Password123!',
      });
      if (volunteerLogin.status !== 200 || volunteerLogin.body.user.role !== 'volunteer') {
        throw new Error('Volunteer login failed after government ID changes');
      }
      const volunteerRedistributions = await request('GET', '/api/redistributions', null, volunteerLogin.body.token);
      if (volunteerRedistributions.status !== 200) {
        throw new Error('Volunteer could not access the existing redistribution dashboard API');
      }

      const adminLogin = await request('POST', '/api/auth/login', {
        email: 'admin_test@food.org',
        password: 'Password123!',
      });
      if (adminLogin.status !== 200 || adminLogin.body.user.role !== 'admin') {
        throw new Error('Admin login failed');
      }
      adminToken = adminLogin.body.token;
    });

    // 3. Authorization Check
    await test('3. Role-Based Authorization Restrictions', async () => {
      // Recipient cannot access donor-only create food listing endpoint
      const unauthorizedRes = await request('POST', '/api/food', {
        foodName: 'Sneaky Food',
      }, recipientToken);
      if (unauthorizedRes.status !== 403) {
        throw new Error(`Expected 403 Forbidden for recipient accessing donor route, got ${unauthorizedRes.status}`);
      }

      // Non-admin cannot access admin users endpoint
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
        throw new Error('Could not create recipient for existing weekly usage migration test');
      }
      const legacyRequestTime = new Date();
      const legacyWeek = getIndianWeek(legacyRequestTime);
      await User.findByIdAndUpdate(legacyRecipient.body.user.id, { weeklyRequestLimit: 1 });
      await FoodRequest.create({
        listing: new mongoose.Types.ObjectId(),
        recipient: legacyRecipient.body.user.id,
        donor: donorId,
        requestedQuantity: 1,
        status: 'REJECTED',
        requestTime: legacyRequestTime,
      });
      const legacyUsage = await request('GET', '/api/requests/weekly-usage', null, legacyRecipient.body.token);
      if (legacyUsage.status !== 200 || legacyUsage.body.usage.used !== 1 ||
          legacyUsage.body.usage.remaining !== 0 ||
          legacyUsage.body.week.weekStart !== legacyWeek.weekStart.toISOString()) {
        throw new Error(`Existing current-week request was not backfilled into the quota: ${JSON.stringify(legacyUsage.body)}`);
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
      if (recipientRes.status !== 201) {
        throw new Error(`Could not create weekly quota recipient: ${JSON.stringify(recipientRes.body)}`);
      }
      const limitedRecipientId = recipientRes.body.user.id;
      const limitedRecipientToken = recipientRes.body.token;

      const initialUsage = await request('GET', '/api/requests/weekly-usage', null, limitedRecipientToken);
      if (initialUsage.status !== 200 || initialUsage.body.usage.limit !== 3 ||
          initialUsage.body.usage.used !== 0 || !initialUsage.body.usage.nextReset) {
        throw new Error(`Default weekly usage response invalid: ${JSON.stringify(initialUsage.body)}`);
      }
      const donorUsageAccess = await request('GET', '/api/requests/weekly-usage', null, donorToken);
      if (donorUsageAccess.status !== 403) {
        throw new Error('A donor accessed the recipient weekly usage endpoint');
      }

      const setLimit = await request('PUT', `/api/admin/weekly-requests/${limitedRecipientId}/limit`, {
        limit: 1,
      }, adminToken);
      if (setLimit.status !== 200 || setLimit.body.recipient.limit !== 1) {
        throw new Error(`Admin could not set a per-recipient weekly limit: ${JSON.stringify(setLimit.body)}`);
      }
      const invalidLimit = await request('PUT', `/api/admin/weekly-requests/${limitedRecipientId}/limit`, {
        limit: -1,
      }, adminToken);
      if (invalidLimit.status !== 400) {
        throw new Error('Admin API accepted an invalid weekly limit');
      }
      const forbiddenLimitChange = await request('PUT', `/api/admin/weekly-requests/${limitedRecipientId}/limit`, {
        limit: 2,
      }, donorToken);
      if (forbiddenLimitChange.status !== 403) {
        throw new Error('A non-admin changed the weekly request limit');
      }

      const failedRequest = await request('POST', '/api/requests', {
        listingId: '000000000000000000000001',
        requestedQuantity: 1,
      }, limitedRecipientToken);
      const afterFailureUsage = await request('GET', '/api/requests/weekly-usage', null, limitedRecipientToken);
      if (failedRequest.status !== 404 || afterFailureUsage.body.usage.used !== 0) {
        throw new Error('A failed request submission consumed weekly quota');
      }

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
      const legacyLimitListing = await createRequestableListing('Legacy quota test listing');
      const legacyQuotaDenied = await request('POST', '/api/requests', {
        listingId: legacyLimitListing._id.toString(),
        requestedQuantity: 1,
      }, legacyRecipient.body.token);
      if (legacyQuotaDenied.status !== 429) {
        throw new Error('Existing requests did not block a new request after feature rollout');
      }

      const [firstListing, secondListing] = await Promise.all([
        createRequestableListing('Concurrent quota listing A'),
        createRequestableListing('Concurrent quota listing B'),
      ]);
      const concurrentResults = await Promise.all([
        request('POST', '/api/requests', { listingId: firstListing._id.toString(), requestedQuantity: 1 }, limitedRecipientToken),
        request('POST', '/api/requests', { listingId: secondListing._id.toString(), requestedQuantity: 1 }, limitedRecipientToken),
      ]);
      const created = concurrentResults.filter((result) => result.status === 201);
      const denied = concurrentResults.filter((result) => result.status === 429);
      if (created.length !== 1 || denied.length !== 1 ||
          denied[0].body.message !== 'Your weekly food request limit has been reached. Please try again next week.') {
        throw new Error(`Concurrent requests bypassed or returned the wrong limit response: ${JSON.stringify(concurrentResults)}`);
      }
      const usedRequestId = created[0].body.request._id;

      const adminView = await request('GET', '/api/admin/weekly-requests', null, adminToken);
      const recipientSummary = adminView.body.recipients.find((recipient) => recipient.id === limitedRecipientId);
      if (adminView.status !== 200 || recipientSummary?.used !== 1 ||
          recipientSummary?.remaining !== 0 || recipientSummary?.reached !== true ||
          !adminView.body.requests.some((item) => item._id === usedRequestId)) {
        throw new Error(`Admin weekly usage/history did not show the reached recipient: ${JSON.stringify(adminView.body)}`);
      }

      const rejectSubmitted = await request('PUT', `/api/requests/${usedRequestId}/reject`, {
        reason: 'Rejected for quota accounting test',
      }, donorToken);
      const afterRejectedUsage = await request('GET', '/api/requests/weekly-usage', null, limitedRecipientToken);
      if (rejectSubmitted.status !== 200 || afterRejectedUsage.body.usage.used !== 1) {
        throw new Error('Rejected submitted request was not retained in weekly usage');
      }

      const raiseLimit = await request('PUT', `/api/admin/weekly-requests/${limitedRecipientId}/limit`, {
        limit: 2,
      }, adminToken);
      const thirdListing = await createRequestableListing('Raised quota listing');
      const secondRequest = await request('POST', '/api/requests', {
        listingId: thirdListing._id.toString(),
        requestedQuantity: 1,
      }, limitedRecipientToken);
      if (raiseLimit.status !== 200 || secondRequest.status !== 201) {
        throw new Error('Updated recipient limit did not take effect immediately');
      }

      const cancelSubmitted = await request('PUT', `/api/requests/${secondRequest.body.request._id}/cancel`, {}, limitedRecipientToken);
      const afterCancelledUsage = await request('GET', '/api/requests/weekly-usage', null, limitedRecipientToken);
      if (cancelSubmitted.status !== 200 || afterCancelledUsage.body.usage.used !== 2 ||
          afterCancelledUsage.body.usage.remaining !== 0) {
        throw new Error('Cancelled submitted request was not retained in weekly usage');
      }
      const finalAdminView = await request('GET', '/api/admin/weekly-requests', null, adminToken);
      const finalRecipientSummary = finalAdminView.body.recipients.find((recipient) => recipient.id === limitedRecipientId);
      const finalStatuses = finalAdminView.body.requests
        .filter((item) => item.recipient?._id === limitedRecipientId)
        .map((item) => item.status);
      if (finalAdminView.status !== 200 || finalRecipientSummary?.used !== 2 ||
          !finalStatuses.includes('REJECTED') || !finalStatuses.includes('CANCELLED')) {
        throw new Error('Admin weekly history did not retain rejected/cancelled request usage');
      }

      const limitAuditCount = await AdminLog.countDocuments({
        admin: adminId,
        action: 'WEEKLY_REQUEST_LIMIT_UPDATED',
        targetId: limitedRecipientId,
      });
      if (limitAuditCount !== 2) {
        throw new Error(`Expected two admin weekly limit audit entries, found ${limitAuditCount}`);
      }
    });

    // 4. Government ID Review and Resubmission
    await test('4. Secure ID Review, Rejection, Resubmission, and Approval', async () => {
      const queueRes = await request('GET', '/api/admin/donor-verifications', null, adminToken);
      if (queueRes.status !== 200 || queueRes.body.verifications.length !== 1) {
        throw new Error('Pending donor submission missing from admin review queue');
      }
      const queuedDonor = queueRes.body.verifications[0];
      if (queuedDonor.governmentId.documentData || queuedDonor.governmentId.status !== 'Pending') {
        throw new Error('Admin verification list exposed document bytes or incorrect status');
      }
      const storedDocument = await User.findById(donorId).select('+governmentId.documentData');
      const defaultSelectedDocument = await User.findById(donorId);
      if (!storedDocument?.governmentId?.documentData?.equals(sampleIdImage) ||
          defaultSelectedDocument?.governmentId?.documentData) {
        throw new Error('ID bytes were not persisted privately or were selected by default');
      }
      const donorProfile = await request('GET', '/api/auth/me', null, donorToken);
      if (donorProfile.body.user.governmentId?.documentData) {
        throw new Error('Donor profile exposed uploaded document bytes');
      }

      const unauthenticatedDocumentRes = await fetch(
        `${baseUrl}/api/admin/donor-verifications/${donorId}/document`
      );
      if (unauthenticatedDocumentRes.status !== 401) {
        throw new Error('Unauthenticated request could access a government ID document');
      }
      const privateDocumentRes = await fetch(
        `${baseUrl}/api/admin/donor-verifications/${donorId}/document`,
        { headers: { Authorization: `Bearer ${donorToken}` } }
      );
      if (privateDocumentRes.status !== 403) {
        throw new Error('Non-admin was able to access a private government ID document');
      }
      const adminDocumentRes = await fetch(
        `${baseUrl}/api/admin/donor-verifications/${donorId}/document`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      if (adminDocumentRes.status !== 200 || !adminDocumentRes.headers.get('cache-control')?.includes('no-store')) {
        throw new Error('Admin document endpoint did not return a private, non-cacheable image');
      }

      const badContentRes = await requestForm('POST', '/api/government-id/me', {
        governmentIdType: 'PAN Card',
      }, {
        content: Buffer.from('not an image'),
        mimeType: 'image/png',
      }, donorToken);
      if (badContentRes.status !== 400) {
        throw new Error('Invalid image content was accepted');
      }

      const invalidFormatRes = await requestForm('POST', '/api/government-id/me', {
        governmentIdType: 'PAN Card',
      }, {
        content: Buffer.from('%PDF-1.7'),
        mimeType: 'application/pdf',
        name: 'identity.pdf',
      }, donorToken);
      if (invalidFormatRes.status !== 400) {
        throw new Error('Unsupported document format was accepted');
      }

      const signatureCases = [
        { mimeType: 'image/jpeg', content: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) },
        { mimeType: 'image/webp', content: Buffer.from('RIFF\0\0\0\0WEBP', 'binary') },
      ];
      for (const image of signatureCases) {
        const validImageRes = await requestForm('POST', '/api/government-id/me', {
          governmentIdType: 'PAN Card',
        }, image, donorToken);
        if (validImageRes.status !== 201) {
          throw new Error(`Supported ${image.mimeType} image was rejected: ${JSON.stringify(validImageRes.body)}`);
        }
      }

      const boundaryImage = Buffer.alloc(5 * 1024 * 1024);
      sampleIdImage.copy(boundaryImage);
      const boundaryRes = await requestForm('POST', '/api/government-id/me', {
        governmentIdType: 'PAN Card',
      }, {
        content: boundaryImage,
        mimeType: 'image/png',
      }, donorToken);
      if (boundaryRes.status !== 201) {
        throw new Error(`A document exactly 5 MB was rejected: ${JSON.stringify(boundaryRes.body)}`);
      }

      const oversizedRes = await requestForm('POST', '/api/government-id/me', {
        governmentIdType: 'PAN Card',
      }, {
        content: Buffer.alloc(5 * 1024 * 1024 + 1),
        mimeType: 'image/png',
      }, donorToken);
      if (oversizedRes.status !== 400) {
        throw new Error('Oversized government ID image was accepted');
      }

      const rejectRes = await request('PUT', `/api/admin/donor-verifications/${donorId}`, {
        status: 'Rejected',
        rejectionReason: 'Image is too blurry.',
      }, adminToken);
      if (rejectRes.status !== 200 || rejectRes.body.governmentId.status !== 'Rejected') {
        throw new Error(`Admin rejection failed: ${JSON.stringify(rejectRes.body)}`);
      }

      const rejectedProfile = await request('GET', '/api/auth/me', null, donorToken);
      if (rejectedProfile.body.user.governmentId?.rejectionReason !== 'Image is too blurry.') {
        throw new Error('Rejection reason was not shown in donor profile');
      }

      const resubmitRes = await requestForm('POST', '/api/government-id/me', {
        governmentIdType: 'PAN Card',
      }, {
        content: sampleIdImage,
        mimeType: 'image/png',
      }, donorToken);
      if (resubmitRes.status !== 201 || resubmitRes.body.governmentId.status !== 'Pending') {
        throw new Error(`Donor resubmission failed: ${JSON.stringify(resubmitRes.body)}`);
      }

      const approveRes = await request('PUT', `/api/admin/donor-verifications/${donorId}`, {
        status: 'Approved',
      }, adminToken);
      if (approveRes.status !== 200 || approveRes.body.governmentId.status !== 'Approved') {
        throw new Error(`Admin approval failed: ${JSON.stringify(approveRes.body)}`);
      }
      const auditCount = await AdminLog.countDocuments({
        action: { $in: ['DONOR_ID_REJECTED', 'DONOR_ID_APPROVED'] },
      });
      if (auditCount !== 2) {
        throw new Error(`Expected review audit entries for rejection and approval, found ${auditCount}`);
      }
    });

    // 5. Create Food Listing
    await test('5. Create Food Listing with Safety Acknowledgement', async () => {
      const futureDate = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
      const res = await request('POST', '/api/food', {
        foodName: 'Vegetable Rice',
        category: 'Cooked Meals',
        quantity: 20,
        unit: 'Meals',
        availableUntil: futureDate,
        safetyAcknowledged: true,
        pickupLocation: {
          address: '123 Charity Lane',
          city: 'Metropolis',
        },
      }, donorToken);

      if (res.status !== 201 || !res.body.listing) {
        throw new Error(`Listing creation failed: ${JSON.stringify(res.body)}`);
      }
      listingId = res.body.listing._id;
      if (res.body.listing.quantity !== 20 || res.body.listing.remainingQuantity !== 20) {
        throw new Error('Listing quantities not correctly initialized');
      }
    });

    // 6. Search & Smart Matching
    await test('6. Search Food & Calculate Smart Match Score', async () => {
      const res = await request('GET', '/api/food?search=Vegetable', null, recipientToken);
      if (res.status !== 200 || res.body.listings.length === 0) {
        throw new Error('Food search did not return created listing');
      }
      const item = res.body.listings[0];
      if (!item.smartMatch || typeof item.smartMatch.score !== 'number') {
        throw new Error('Smart match score calculation missing from listing result');
      }
      if (!item.smartMatch.breakdown) {
        throw new Error('Smart match transparent breakdown missing');
      }
    });

    // 7. Food Request Creation
    await test('7. Create Food Request with Quantity Validation', async () => {
      // Exceed available quantity test
      const invalidQtyRes = await request('POST', '/api/requests', {
        listingId,
        requestedQuantity: 50, // Available is 20
      }, recipientToken);
      if (invalidQtyRes.status !== 400) {
        throw new Error('Expected 400 when requested quantity exceeds available');
      }

      // Valid request for 5 meals
      const validRes = await request('POST', '/api/requests', {
        listingId,
        requestedQuantity: 5,
        message: 'Requesting 5 meals for community shelter.',
      }, recipientToken);

      if (validRes.status !== 201 || !validRes.body.request) {
        throw new Error(`Request creation failed: ${JSON.stringify(validRes.body)}`);
      }
      requestId = validRes.body.request._id;
    });

    // 8. Approve Food Request & Create Redistribution
    await test('8. Approve Food Request & Create Redistribution Transaction', async () => {
      const res = await request('PUT', `/api/requests/${requestId}/approve`, {}, donorToken);
      if (res.status !== 200 || !res.body.redistribution) {
        throw new Error(`Approval failed: ${JSON.stringify(res.body)}`);
      }
      redistributionId = res.body.redistribution._id;

      // Verify listing remaining quantity decreased from 20 to 15
      const listingRes = await request('GET', `/api/food/${listingId}`);
      if (listingRes.body.listing.remainingQuantity !== 15) {
        throw new Error(`Expected remainingQuantity to be 15, got ${listingRes.body.listing.remainingQuantity}`);
      }
    });

    // 9. Confirm Collection & Handover -> Automatic Rewards
    await test('9. Confirm Collection, Handover & Automated Rewards Disbursement', async () => {
      // Recipient confirms collection
      const collectRes = await request('PUT', `/api/redistributions/${redistributionId}/collect`, {}, recipientToken);
      if (collectRes.status !== 200 || collectRes.body.redistribution.status !== 'COLLECTED') {
        throw new Error('Recipient collection confirmation failed');
      }

      // Donor confirms handover -> triggers completion and reward points!
      const completeRes = await request('PUT', `/api/redistributions/${redistributionId}/complete`, {
        notes: 'Handover complete and safe.',
      }, donorToken);

      if (completeRes.status !== 200 || completeRes.body.redistribution.status !== 'COMPLETED') {
        throw new Error('Donor handover completion failed');
      }

      // Verify donor received reward points
      const donorUser = await User.findById(donorId);
      if (donorUser.rewardPoints < 10) {
        throw new Error(`Expected donor to have at least 10 reward points, got ${donorUser.rewardPoints}`);
      }

      // Verify recipient received reward points
      const recipUser = await User.findById(recipientId);
      if (recipUser.rewardPoints < 10) {
        throw new Error(`Expected recipient to have at least 10 reward points, got ${recipUser.rewardPoints}`);
      }
    });

    // 10. Prevent Duplicate Rewards
    await test('10. Duplicate Reward Prevention Check', async () => {
      // Trying to complete already completed transaction must return error 400
      const duplicateRes = await request('PUT', `/api/redistributions/${redistributionId}/complete`, {}, donorToken);
      if (duplicateRes.status !== 400) {
        throw new Error(`Expected 400 for already completed redistribution, got ${duplicateRes.status}`);
      }

      // Count rewards for this transaction
      const rewardsCount = await Reward.countDocuments({
        user: donorId,
        transaction: redistributionId,
      });
      if (rewardsCount !== 1) {
        throw new Error(`Expected exactly 1 reward transaction for donor, found ${rewardsCount}`);
      }
    });

    // 11. Expired Listing Prevention
    await test('11. Expired Food Listing Rejection', async () => {
      // Create listing with past date
      const pastListing = await FoodListing.create({
        donor: donorId,
        foodName: 'Old Bread',
        category: 'Bakery',
        quantity: 5,
        unit: 'Boxes',
        availableFrom: new Date(Date.now() - 48 * 60 * 60 * 1000),
        availableUntil: new Date(Date.now() - 24 * 60 * 60 * 1000), // Expired yesterday
        pickupLocation: {
          address: 'Old Warehouse 9, Dock A',
          city: 'Metropolis',
        },
        safetyAcknowledged: true,
        status: 'AVAILABLE',
      });

      const res = await request('POST', '/api/requests', {
        listingId: pastListing._id.toString(),
        requestedQuantity: 2,
      }, recipientToken);

      if (res.status !== 400) {
        throw new Error(`Expected 400 for requesting expired food, got ${res.status}`);
      }
    });

    // 12. Admin Panel & Audit Logging
    await test('12. Admin Analytics, User Management & Audit Logging', async () => {
      const dashRes = await request('GET', '/api/admin/dashboard', null, adminToken);
      if (dashRes.status !== 200 || !dashRes.body.summary) {
        throw new Error('Admin dashboard fetch failed');
      }

      const usersRes = await request('GET', '/api/admin/users', null, adminToken);
      if (usersRes.status !== 200 || usersRes.body.users.length === 0) {
        throw new Error('Admin users list fetch failed');
      }

      // Admin updates user status (e.g. suspend and reactivate)
      const suspendRes = await request('PUT', `/api/admin/users/${donorId}/status`, {
        status: 'suspended',
        reason: 'Automated test audit check',
      }, adminToken);
      if (suspendRes.status !== 200 || suspendRes.body.user.status !== 'suspended') {
        throw new Error('Admin user suspension failed');
      }

      // Check that suspended user cannot access endpoints
      const blockedRes = await request('GET', '/api/auth/me', null, donorToken);
      if (blockedRes.status !== 403) {
        throw new Error(`Expected 403 for suspended user, got ${blockedRes.status}`);
      }

      // Reactivate user
      await request('PUT', `/api/admin/users/${donorId}/status`, {
        status: 'active',
      }, adminToken);
    });

  } catch (globalErr) {
    console.error('Fatal test error:', globalErr);
  } finally {
    if (server) {
      server.close();
    }
    await disconnectDB();
  }

  console.log('\n======================================================');
  console.log(`🏁 TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    console.log('🎉 ALL BACKEND UNIT AND INTEGRATION TESTS PASSED!');
    process.exit(0);
  }
};

runAllTests();
