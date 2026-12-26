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

    // Verify listing is open for requests
    if (listing.status !== 'AVAILABLE' && listing.status !== 'REQUESTED') {
      return res.status(400).json({
        success: false,
        message: `This listing is currently in ${listing.status} status and cannot accept new requests.`,
      });
    }

    // Verify listing has not expired
    if (new Date() > new Date(listing.availableUntil)) {
      listing.status = 'EXPIRED';
      await listing.save();
      return res.status(400).json({
        success: false,
        message: 'This food listing has expired and can no longer receive requests.',
      });
    }

    // Verify requested quantity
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

    // Check if recipient already has a pending request for this listing
    const existingPending = await FoodRequest.findOne({
      listing: listing._id,
      recipient: req.user.id,
      status: 'PENDING',
    });
    if (existingPending) {
      return res.status(400).json({
        success: false,
        message: 'You already have a pending request for this food listing.',
      });
    }

    // Prevent donor from requesting their own food
    if (listing.donor.toString() === req.user.id) {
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

    // Update listing state to REQUESTED if still AVAILABLE
    if (listing.status === 'AVAILABLE') {
      listing.status = 'REQUESTED';
      await listing.save();
    }

    // Notify donor of incoming request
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
    const query = {};

    if (status && status !== 'ALL') {
      query.status = status;
    }
    if (listingId) {
      query.listing = listingId;
    }

    // Role-based scoping
    if (req.user.role === 'donor') {
      query.donor = req.user.id;
    } else if (req.user.role === 'recipient') {
      query.recipient = req.user.id;
    }
    // Admins see all requests

    const requests = await FoodRequest.find(query)
      .populate('listing', 'foodName category quantity unit pickupLocation availableUntil status image')
      .populate('recipient', 'name organizationName organizationType phone email address.city')
      .populate('donor', 'name organizationName organizationType phone email')
      .sort({ createdAt: -1 });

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
    const user = await User.findById(req.user.id).select('weeklyRequestLimit weeklyRequestUsage');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Recipient not found.' });
    }
    const requests = await FoodRequest.find({
      recipient: req.user.id,
      requestTime: { $gte: week.weekStart, $lt: week.nextReset },
    })
      .select('listing status requestedQuantity requestTime rejectionReason')
      .populate('listing', 'foodName unit')
      .sort({ requestTime: -1 })
      .lean();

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
    const request = await FoodRequest.findById(req.params.id)
      .populate('listing')
      .populate('recipient', 'name organizationName organizationType phone email address')
      .populate('donor', 'name organizationName organizationType phone email address');

    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    const isAuthorized =
      req.user.role === 'admin' ||
      req.user.id === request.recipient._id.toString() ||
      req.user.id === request.donor._id.toString();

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
    const request = await FoodRequest.findById(req.params.id)
      .populate('listing')
      .populate('recipient', 'name email phone');

    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    // Verify ownership or admin
    if (request.donor.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: Only the listing donor or admin can approve this request.',
      });
    }

    if (request.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `Request is already in ${request.status} status and cannot be approved.`,
      });
    }

    const listing = request.listing;
    const currentRemaining = listing.remainingQuantity !== undefined ? listing.remainingQuantity : listing.quantity;

    if (request.requestedQuantity > currentRemaining) {
      return res.status(400).json({
        success: false,
        message: `Insufficient quantity available (${currentRemaining} ${listing.unit}) for requested quantity (${request.requestedQuantity} ${listing.unit}).`,
      });
    }

    // Update remaining quantity
    listing.remainingQuantity = currentRemaining - request.requestedQuantity;
    if (listing.remainingQuantity <= 0) {
      listing.status = 'APPROVED'; // All quantity allocated
    }
    await listing.save();

    // Mark request approved
    request.status = 'APPROVED';
    request.approvalTime = new Date();
    await request.save();

    // Create Redistribution transaction record
    const redistribution = await Redistribution.create({
      listing: listing._id,
      request: request._id,
      donor: request.donor,
      recipient: request.recipient._id,
      quantity: request.requestedQuantity,
      unit: listing.unit,
      pickupLocation: listing.pickupLocation,
      scheduledTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // Default 2 hours window
      status: 'SCHEDULED',
    });

    // Notify recipient of approval with verification instructions
    await createNotification({
      userId: request.recipient._id,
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
    const request = await FoodRequest.findById(req.params.id).populate('listing');

    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    if (request.donor.toString() !== req.user.id && req.user.role !== 'admin') {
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

    request.status = 'REJECTED';
    request.rejectionReason = reason || 'Declined by donor';
    request.rejectionTime = new Date();
    await request.save();

    // Check if listing has any other pending requests; if not, revert status to AVAILABLE
    const otherPending = await FoodRequest.countDocuments({
      listing: request.listing._id,
      status: 'PENDING',
    });
    if (otherPending === 0 && request.listing.remainingQuantity > 0) {
      await FoodListing.findByIdAndUpdate(request.listing._id, { status: 'AVAILABLE' });
    }

    // Notify recipient
    await createNotification({
      userId: request.recipient,
      title: 'Request Declined',
      type: 'REQUEST_REJECTED',
      message: `Your request for ${request.listing.foodName} was not approved: ${request.rejectionReason}.`,
      data: { listingId: request.listing._id, requestId: request._id },
    });

    res.json({
      success: true,
      message: 'Request has been rejected.',
      request,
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

    if (request.recipient.toString() !== req.user.id && req.user.role !== 'admin') {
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

    request.status = 'CANCELLED';
    await request.save();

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
