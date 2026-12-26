const { getDb } = require('../config/firebase');
const {
  COLLECTIONS,
  toDate,
  serializeDoc,
  populateField,
  sortDocs,
  pickFields,
  createAppError,
} = require('../config/firestoreHelpers');
const FoodRequest = require('../models/FoodRequest');
const FoodListing = require('../models/FoodListing');
const Redistribution = require('../models/Redistribution');
const User = require('../models/User');
const {
  getIndianWeek,
  initializeWeeklyRequestUsage,
  getRecipientWeeklyUsage,
  releaseWeeklyRequest,
  reserveWeeklyRequest,
} = require('../services/weeklyRequestService');
const { createNotification } = require('../services/notificationService');

// @desc    Create a food request
// @route   POST /api/requests
// @access  Private (Recipient, Admin)
const createRequest = async (req, res, next) => {
  try {
    const { listingId, requestedQuantity, message } = req.body;

    const listing = await FoodListing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ success: false, message: 'Food listing not found.' });
    }

    if (listing.status !== 'AVAILABLE' && listing.status !== 'REQUESTED') {
      return res.status(400).json({
        success: false,
        message: `This listing is currently in ${listing.status} status and cannot accept new requests.`,
      });
    }

    if (new Date() > toDate(listing.availableUntil)) {
      await FoodListing.updateById(listing._id, { status: 'EXPIRED' });
      return res.status(400).json({
        success: false,
        message: 'This food listing has expired and can no longer receive requests.',
      });
    }

    const qty = Number(requestedQuantity);
    if (!qty || qty <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Requested quantity must be at least 1.',
      });
    }

    const availableQty = listing.remainingQuantity !== undefined ? listing.remainingQuantity : listing.quantity;
    if (qty > availableQty) {
      return res.status(400).json({
        success: false,
        message: `Requested quantity (${qty} ${listing.unit}) exceeds currently available quantity (${availableQty} ${listing.unit}).`,
      });
    }

    const existingForListing = await FoodRequest.findAll([['listing', '==', listing._id]]);
    const existingPending = existingForListing.find(
      (r) => r.recipient === req.user.id && r.status === 'PENDING'
    );
    if (existingPending) {
      return res.status(400).json({
        success: false,
        message: 'You already have a pending request for this food listing.',
      });
    }

    if (listing.donor === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot request your own food listing.',
      });
    }

    const requestTime = new Date();
    let quotaReservation = null;
    if (req.user.role === 'recipient') {
      quotaReservation = await reserveWeeklyRequest(User, FoodRequest, req.user.id, requestTime);
      if (!quotaReservation) {
        return res.status(429).json({
          success: false,
          message: 'Your weekly food request limit has been reached. Please try again next week.',
        });
      }
    }

    let request;
    try {
      request = await FoodRequest.create({
        listing: listing._id,
        recipient: req.user.id,
        donor: listing.donor,
        requestedQuantity: qty,
        message: message || '',
        status: 'PENDING',
        requestTime,
      });
    } catch (error) {
      if (quotaReservation) {
        await releaseWeeklyRequest(User, req.user.id, quotaReservation.weekStart);
      }
      throw error;
    }

    if (listing.status === 'AVAILABLE') {
      await FoodListing.updateById(listing._id, { status: 'REQUESTED' });
    }

    await createNotification({
      userId: listing.donor,
      title: `📩 New Request for ${listing.foodName}`,
      type: 'REQUEST_NEW',
      message: `${req.user.name} requested ${qty} ${listing.unit} of ${listing.foodName}.`,
      data: {
        listingId: listing._id,
        requestId: request._id,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Your request has been submitted to the food donor.',
      request,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get requests filtered by user role
// @route   GET /api/requests
// @access  Private
const getRequests = async (req, res, next) => {
  try {
    const { status, listingId } = req.query;
    const whereClauses = [];

    if (req.user.role === 'donor') {
      whereClauses.push(['donor', '==', req.user.id]);
    } else if (req.user.role === 'recipient') {
      whereClauses.push(['recipient', '==', req.user.id]);
    } else if (listingId) {
      whereClauses.push(['listing', '==', listingId]);
    } else if (status && status !== 'ALL') {
      whereClauses.push(['status', '==', status]);
    }

    let requests = await FoodRequest.findAll(whereClauses);

    if (status && status !== 'ALL') {
      requests = requests.filter((r) => r.status === status);
    }
    if (listingId) {
      requests = requests.filter((r) => r.listing === listingId);
    }

    requests = sortDocs(requests, 'createdAt', 'desc');
    requests = await populateField(requests, 'listing', COLLECTIONS.FOOD_LISTINGS, [
      'foodName',
      'category',
      'quantity',
      'unit',
      'pickupLocation',
      'availableUntil',
      'status',
      'image',
    ]);
    requests = await populateField(requests, 'recipient', COLLECTIONS.USERS, [
      'name',
      'organizationName',
      'organizationType',
      'phone',
      'email',
      'address.city',
    ]);
    requests = await populateField(requests, 'donor', COLLECTIONS.USERS, [
      'name',
      'organizationName',
      'organizationType',
      'phone',
      'email',
    ]);

    res.json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    next(error);
  }
};

const getMyWeeklyRequestHistory = async (req, res, next) => {
  try {
    const week = getIndianWeek();
    await initializeWeeklyRequestUsage(User, FoodRequest, req.user.id);
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Recipient not found.' });
    }

    const allRequests = await FoodRequest.findAll([['recipient', '==', req.user.id]]);
    let requests = allRequests
      .filter((r) => {
        const rt = toDate(r.requestTime);
        return rt && rt >= week.weekStart && rt < week.nextReset;
      })
      .map((r) => pickFields(r, ['listing', 'status', 'requestedQuantity', 'requestTime', 'rejectionReason']));

    requests = sortDocs(requests, 'requestTime', 'desc');
    requests = await populateField(requests, 'listing', COLLECTIONS.FOOD_LISTINGS, ['foodName', 'unit']);

    res.json({
      success: true,
      week: {
        weekStart: week.weekStart.toISOString(),
        weekStartDate: week.weekStartDate,
        nextReset: week.nextReset.toISOString(),
        timeZone: 'Asia/Kolkata',
      },
      usage: getRecipientWeeklyUsage(user),
      requests,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single request by ID
// @route   GET /api/requests/:id
// @access  Private
const getRequestById = async (req, res, next) => {
  try {
    let request = await FoodRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    request = await populateField(request, 'listing', COLLECTIONS.FOOD_LISTINGS);
    request = await populateField(request, 'recipient', COLLECTIONS.USERS, [
      'name',
      'organizationName',
      'organizationType',
      'phone',
      'email',
      'address',
    ]);
    request = await populateField(request, 'donor', COLLECTIONS.USERS, [
      'name',
      'organizationName',
      'organizationType',
      'phone',
      'email',
      'address',
    ]);

    const recipientId = request.recipient?._id || request.recipient;
    const donorId = request.donor?._id || request.donor;
    const isAuthorized =
      req.user.role === 'admin' ||
      req.user.id === recipientId ||
      req.user.id === donorId;

    if (!isAuthorized) {
      return res.status(403).json({ success: false, message: 'Unauthorized to view this request.' });
    }

    res.json({
      success: true,
      request,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve a food request
// @route   PUT /api/requests/:id/approve
// @access  Private (Donor, Admin)
const approveRequest = async (req, res, next) => {
  try {
    const db = getDb();
    const requestRef = db.collection(COLLECTIONS.FOOD_REQUESTS).doc(req.params.id);

    const { request, listing, redistribution } = await db.runTransaction(async (tx) => {
      const requestSnap = await tx.get(requestRef);
      if (!requestSnap.exists) {
        throw createAppError('Request not found.', 404);
      }
      const reqDoc = serializeDoc(requestSnap);

      if (reqDoc.donor !== req.user.id && req.user.role !== 'admin') {
        throw createAppError('Unauthorized: Only the listing donor or admin can approve this request.', 403);
      }

      if (reqDoc.status !== 'PENDING') {
        throw createAppError(`Request is already in ${reqDoc.status} status and cannot be approved.`, 400);
      }

      const listingRef = db.collection(COLLECTIONS.FOOD_LISTINGS).doc(reqDoc.listing);
      const listingSnap = await tx.get(listingRef);
      if (!listingSnap.exists) {
        throw createAppError('Associated food listing not found.', 404);
      }
      const listingDoc = serializeDoc(listingSnap);

      const currentRemaining =
        listingDoc.remainingQuantity !== undefined ? listingDoc.remainingQuantity : listingDoc.quantity;

      if (reqDoc.requestedQuantity > currentRemaining) {
        throw createAppError(
          `Insufficient quantity available (${currentRemaining} ${listingDoc.unit}) for requested quantity (${reqDoc.requestedQuantity} ${listingDoc.unit}).`,
          400
        );
      }

      const now = new Date();
      const newRemaining = currentRemaining - reqDoc.requestedQuantity;
      const listingUpdates = {
        remainingQuantity: newRemaining,
        updatedAt: now,
      };
      if (newRemaining <= 0) {
        listingUpdates.status = 'APPROVED';
      }
      tx.update(listingRef, listingUpdates);

      tx.update(requestRef, {
        status: 'APPROVED',
        approvalTime: now,
        updatedAt: now,
      });

      // Deterministic doc ID enforces 1 redistribution per approved request
      const redistRef = db.collection(COLLECTIONS.REDISTRIBUTIONS).doc(reqDoc._id);
      const redistData = {
        listing: listingDoc._id,
        request: reqDoc._id,
        donor: reqDoc.donor,
        recipient: reqDoc.recipient,
        volunteer: null,
        quantity: reqDoc.requestedQuantity,
        unit: listingDoc.unit || 'Meals',
        pickupLocation: {
          address: listingDoc.pickupLocation?.address || 'Community Center',
          city: listingDoc.pickupLocation?.city || 'Metropolis',
          state: listingDoc.pickupLocation?.state || 'State',
          zip: listingDoc.pickupLocation?.zip || '',
          instructions: listingDoc.pickupLocation?.instructions || '',
        },
        scheduledTime: new Date(Date.now() + 2 * 60 * 60 * 1000),
        handoverTime: null,
        status: 'SCHEDULED',
        donorConfirmed: false,
        recipientConfirmed: false,
        volunteerConfirmed: false,
        verificationNotes: '',
        verificationCode: Redistribution.generateVerificationCode(),
        cancellationReason: '',
        createdAt: now,
        updatedAt: now,
      };
      tx.set(redistRef, redistData);

      return {
        request: { ...reqDoc, status: 'APPROVED', approvalTime: now },
        listing: { ...listingDoc, ...listingUpdates },
        redistribution: { ...redistData, _id: redistRef.id, id: redistRef.id },
      };
    });

    await createNotification({
      userId: request.recipient,
      title: '✅ Request Approved!',
      type: 'REQUEST_APPROVED',
      message: `Your request for ${request.requestedQuantity} ${listing.unit} of ${listing.foodName} has been approved. Verification Code: ${redistribution.verificationCode}`,
      data: {
        listingId: listing._id,
        requestId: request._id,
        transactionId: redistribution._id,
      },
    });

    res.json({
      success: true,
      message: 'Request approved successfully. Redistribution handover has been scheduled.',
      request,
      redistribution,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject a food request
// @route   PUT /api/requests/:id/reject
// @access  Private (Donor, Admin)
const rejectRequest = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const request = await FoodRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    if (request.donor !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: Only the listing donor or admin can reject this request.',
      });
    }

    if (request.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `Request is already in ${request.status} status.`,
      });
    }

    const listing = await FoodListing.findById(request.listing);
    const updatedRequest = await FoodRequest.updateById(request._id, {
      status: 'REJECTED',
      rejectionReason: reason || 'Declined by donor',
      rejectionTime: new Date(),
    });

    if (listing) {
      const siblingRequests = await FoodRequest.findAll([['listing', '==', listing._id]]);
      const otherPending = siblingRequests.filter((r) => r.status === 'PENDING').length;
      if (otherPending === 0 && listing.remainingQuantity > 0) {
        await FoodListing.updateById(listing._id, { status: 'AVAILABLE' });
      }
    }

    await createNotification({
      userId: request.recipient,
      title: 'Request Declined',
      type: 'REQUEST_REJECTED',
      message: `Your request for ${listing?.foodName || 'food'} was not approved: ${updatedRequest.rejectionReason}.`,
      data: { listingId: request.listing, requestId: request._id },
    });

    res.json({
      success: true,
      message: 'Request has been rejected.',
      request: updatedRequest,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel request by recipient
// @route   PUT /api/requests/:id/cancel
// @access  Private (Recipient, Admin)
const cancelRequest = async (req, res, next) => {
  try {
    const request = await FoodRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    if (request.recipient !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only cancel your own requests.',
      });
    }

    if (request.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel request in ${request.status} status.`,
      });
    }

    await FoodRequest.updateById(request._id, { status: 'CANCELLED' });

    res.json({
      success: true,
      message: 'Request cancelled successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createRequest,
  getRequests,
  getMyWeeklyRequestHistory,
  getRequestById,
  approveRequest,
  rejectRequest,
  cancelRequest,
};
