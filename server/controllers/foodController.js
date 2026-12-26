const FoodListing = require('../models/FoodListing');
const FoodRequest = require('../models/FoodRequest');
const User = require('../models/User');
const { calculateSmartMatchScore } = require('../services/matchingService');
const { notifyMultipleUsers } = require('../services/notificationService');

// @desc    Create new food listing
// @route   POST /api/food
// @access  Private (Donor, Admin)
const createFoodListing = async (req, res, next) => {
  try {
    if (req.user.role === 'donor' && req.user.governmentId?.status !== 'Approved') {
      return res.status(403).json({
        success: false,
        message: 'Government ID verification must be approved before you can create food listings.',
      });
    }

    const {
      foodName,
      category,
      description,
      quantity,
      unit,
      preparationDateTime,
      availableFrom,
      availableUntil,
      pickupLocation,
      foodCondition,
      image,
      safetyAcknowledged,
      dietaryInfo,
    } = req.body;

    // Validate availableUntil is in the future
    if (new Date(availableUntil) <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Availability end date and time must be set to a future time.',
      });
    }

    if (!safetyAcknowledged) {
      return res.status(400).json({
        success: false,
        message: 'Food safety declaration is mandatory before publishing food.',
      });
    }

    const listing = await FoodListing.create({
      donor: req.user.id,
      foodName,
      category,
      description: description || '',
      quantity: Number(quantity),
      remainingQuantity: Number(quantity),
      unit,
      preparationDateTime: preparationDateTime || new Date(),
      availableFrom: availableFrom || new Date(),
      availableUntil: new Date(availableUntil),
      pickupLocation: pickupLocation || {
        address: req.user.address?.street || 'Community Center',
        city: req.user.address?.city || 'Metropolis',
        state: req.user.address?.state || 'State',
        zip: req.user.address?.zip || '',
        instructions: pickupLocation?.instructions || '',
        coordinates: req.user.address?.coordinates || { lat: 28.6139, lng: 77.2090 },
      },
      foodCondition: foodCondition || 'Freshly Prepared',
      image: image || '',
      safetyAcknowledged: true,
      dietaryInfo: dietaryInfo || { isVegetarian: true, isVegan: false, allergens: [] },
      status: 'AVAILABLE',
    });

    // Notify registered recipients about new surplus food in background
    try {
      const recipientUsers = await User.find({ role: 'recipient', status: 'active' }).select('_id');
      const recipientIds = recipientUsers.map((u) => u._id);
      if (recipientIds.length > 0) {
        notifyMultipleUsers(recipientIds, {
          title: `🍲 New Food Available: ${listing.foodName}`,
          type: 'LISTING_MATCH',
          message: `${listing.quantity} ${listing.unit} of ${listing.category} available in ${listing.pickupLocation.city}.`,
          data: { listingId: listing._id },
        });
      }
    } catch (notifErr) {
      console.error('Notification error on listing create:', notifErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'Food listing created and published successfully!',
      listing,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get food listings with search, filters, pagination, and smart matching
// @route   GET /api/food
// @access  Public / Authenticated
const getFoodListings = async (req, res, next) => {
  try {
    const {
      search,
      category,
      status,
      city,
      donorId,
      minQuantity,
      sortBy = 'newest',
      page = 1,
      limit = 20,
    } = req.query;

    const query = {};

    // Auto expire listings whose availableUntil has passed
    await FoodListing.updateMany(
      {
        availableUntil: { $lt: new Date() },
        status: { $in: ['AVAILABLE', 'REQUESTED'] },
      },
      { $set: { status: 'EXPIRED' } }
    );

    // Filter by status (default to AVAILABLE for public search if not specified)
    if (status) {
      if (status !== 'ALL') {
        query.status = status;
      }
    } else if (!donorId) {
      query.status = 'AVAILABLE';
    }

    // Donor specific query
    if (donorId) {
      query.donor = donorId;
    }

    // Category filter
    if (category && category !== 'All') {
      query.category = category;
    }

    // City filter
    if (city) {
      query['pickupLocation.city'] = new RegExp(city, 'i');
    }

    // Min quantity filter
    if (minQuantity) {
      query.remainingQuantity = { $gte: Number(minQuantity) };
    }

    // Search term
    if (search && search.trim() !== '') {
      query.$or = [
        { foodName: { $regex: search.trim(), $options: 'i' } },
        { description: { $regex: search.trim(), $options: 'i' } },
        { 'pickupLocation.city': { $regex: search.trim(), $options: 'i' } },
      ];
    }

    // Determine DB sorting
    let sortOptions = { createdAt: -1 };
    if (sortBy === 'expiring_soon') {
      sortOptions = { availableUntil: 1 };
    } else if (sortBy === 'quantity_desc') {
      sortOptions = { remainingQuantity: -1 };
    } else if (sortBy === 'oldest') {
      sortOptions = { createdAt: 1 };
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const total = await FoodListing.countDocuments(query);
    const listings = await FoodListing.find(query)
      .populate('donor', 'name organizationName organizationType address.city')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Calculate smart match score for each listing
    const listingsWithScores = await Promise.all(
      listings.map(async (item) => {
        const matchData = await calculateSmartMatchScore(item, req.user || null);
        return {
          ...item,
          smartMatch: matchData,
        };
      })
    );

    // If requested sort by smart match score
    if (sortBy === 'smart_match') {
      listingsWithScores.sort((a, b) => b.smartMatch.score - a.smartMatch.score);
    }

    res.json({
      success: true,
      count: listingsWithScores.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      listings: listingsWithScores,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single food listing by ID
// @route   GET /api/food/:id
// @access  Public / Authenticated
const getFoodListingById = async (req, res, next) => {
  try {
    const listing = await FoodListing.findById(req.params.id)
      .populate('donor', 'name email phone organizationName organizationType address')
      .lean();

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Food listing not found.' });
    }

    // Auto expire check
    if (listing.availableUntil < new Date() && listing.status === 'AVAILABLE') {
      await FoodListing.findByIdAndUpdate(listing._id, { status: 'EXPIRED' });
      listing.status = 'EXPIRED';
    }

    // Privacy Protection: only reveal donor's exact phone and street to the donor themselves, an admin,
    // or a recipient who has an approved/active request for this listing
    const isOwner = req.user && req.user.id === listing.donor._id.toString();
    const isAdmin = req.user && req.user.role === 'admin';
    let isApprovedRecipient = false;

    if (req.user && req.user.role === 'recipient') {
      const approvedRequest = await FoodRequest.findOne({
        listing: listing._id,
        recipient: req.user.id,
        status: { $in: ['APPROVED', 'COLLECTED', 'COMPLETED'] },
      });
      if (approvedRequest) isApprovedRecipient = true;
    }

    if (!isOwner && !isAdmin && !isApprovedRecipient) {
      // Obfuscate private contact information on public view
      listing.donor = {
        _id: listing.donor._id,
        name: listing.donor.name,
        organizationName: listing.donor.organizationName,
        organizationType: listing.donor.organizationType,
        address: {
          city: listing.donor.address?.city || listing.pickupLocation?.city,
          state: listing.donor.address?.state || listing.pickupLocation?.state,
        },
      };
      // Keep exact pickup instructions private until approved
      listing.pickupLocation = {
        city: listing.pickupLocation?.city,
        state: listing.pickupLocation?.state,
        address: `${listing.pickupLocation?.city || 'City'}, ${listing.pickupLocation?.state || ''} (Exact address revealed after approval)`,
        instructions: 'Pickup coordination details will be provided once request is approved.',
      };
    }

    const smartMatch = await calculateSmartMatchScore(listing, req.user || null);

    res.json({
      success: true,
      listing,
      smartMatch,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update food listing
// @route   PUT /api/food/:id
// @access  Private (Donor, Admin)
const updateFoodListing = async (req, res, next) => {
  try {
    const listing = await FoodListing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Food listing not found.' });
    }

    // Ownership check
    if (listing.donor.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only edit your own listings.',
      });
    }

    // Terminal states check
    if (['COMPLETED', 'CANCELLED'].includes(listing.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot edit listing in ${listing.status} state.`,
      });
    }

    const {
      foodName,
      category,
      description,
      quantity,
      unit,
      availableUntil,
      pickupLocation,
      foodCondition,
      image,
      status,
    } = req.body;

    if (foodName) listing.foodName = foodName;
    if (category) listing.category = category;
    if (description !== undefined) listing.description = description;
    if (quantity) {
      listing.quantity = Number(quantity);
      if (listing.remainingQuantity > Number(quantity)) {
        listing.remainingQuantity = Number(quantity);
      }
    }
    if (unit) listing.unit = unit;
    if (availableUntil) listing.availableUntil = new Date(availableUntil);
    if (pickupLocation) listing.pickupLocation = { ...listing.pickupLocation, ...pickupLocation };
    if (foodCondition) listing.foodCondition = foodCondition;
    if (image !== undefined) listing.image = image;
    if (status && ['AVAILABLE', 'DRAFT', 'CANCELLED'].includes(status)) {
      listing.status = status;
    }

    await listing.save();

    res.json({
      success: true,
      message: 'Listing updated successfully.',
      listing,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel / Delete food listing
// @route   DELETE /api/food/:id
// @access  Private (Donor, Admin)
const cancelFoodListing = async (req, res, next) => {
  try {
    const listing = await FoodListing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Food listing not found.' });
    }

    if (listing.donor.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only cancel your own listings.',
      });
    }

    listing.status = 'CANCELLED';
    await listing.save();

    // Cancel any pending requests for this listing
    await FoodRequest.updateMany(
      { listing: listing._id, status: 'PENDING' },
      { $set: { status: 'CANCELLED', rejectionReason: 'Listing cancelled by donor' } }
    );

    res.json({
      success: true,
      message: 'Listing has been cancelled successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createFoodListing,
  getFoodListings,
  getFoodListingById,
  updateFoodListing,
  cancelFoodListing,
};
