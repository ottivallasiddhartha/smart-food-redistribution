const FoodListing = require('../models/FoodListing');
const FoodRequest = require('../models/FoodRequest');
const User = require('../models/User');
const {
  COLLECTIONS,
  toDate,
  populateField,
  matchesSearch,
  sortDocs,
  paginateDocs,
} = require('../config/firestoreHelpers');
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
        coordinates: req.user.address?.coordinates || { lat: 28.6139, lng: 77.209 },
      },
      foodCondition: foodCondition || 'Freshly Prepared',
      image: image || '',
      safetyAcknowledged: true,
      dietaryInfo: dietaryInfo || { isVegetarian: true, isVegan: false, allergens: [] },
      status: 'AVAILABLE',
    });

    // Notify registered recipients about new surplus food
    try {
      const recipientUsers = await User.findAll([['role', '==', 'recipient']]);
      const recipientIds = recipientUsers
        .filter((u) => u.status === 'active')
        .map((u) => u._id);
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

    // Auto expire listings whose availableUntil has passed
    await FoodListing.expirePastListings();

    const whereClauses = [];
    if (donorId) {
      whereClauses.push(['donor', '==', donorId]);
    } else if (status && status !== 'ALL') {
      whereClauses.push(['status', '==', status]);
    } else if (!status) {
      whereClauses.push(['status', '==', 'AVAILABLE']);
    }

    let items = await FoodListing.findAll(whereClauses);

    if (donorId && status && status !== 'ALL') {
      items = items.filter((item) => item.status === status);
    }

    if (category && category !== 'All') {
      items = items.filter((item) => item.category === category);
    }

    if (city && city.trim() !== '') {
      const cityLower = city.trim().toLowerCase();
      items = items.filter((item) =>
        (item.pickupLocation?.city || '').toLowerCase().includes(cityLower)
      );
    }

    if (minQuantity) {
      const minQtyNum = Number(minQuantity);
      items = items.filter((item) => Number(item.remainingQuantity ?? item.quantity) >= minQtyNum);
    }

    if (search && search.trim() !== '') {
      items = items.filter((item) =>
        matchesSearch(item, search, ['foodName', 'description', 'pickupLocation.city'])
      );
    }

    if (sortBy === 'expiring_soon') {
      items = sortDocs(items, 'availableUntil', 'asc');
    } else if (sortBy === 'quantity_desc') {
      items = sortDocs(items, 'remainingQuantity', 'desc');
    } else if (sortBy === 'oldest') {
      items = sortDocs(items, 'createdAt', 'asc');
    } else {
      items = sortDocs(items, 'createdAt', 'desc');
    }

    const { items: pageItems, count, total, page: pageNum, totalPages } = paginateDocs(items, page, limit);

    const populated = await populateField(
      pageItems,
      'donor',
      COLLECTIONS.USERS,
      ['name', 'organizationName', 'organizationType', 'address.city']
    );

    const listingsWithScores = await Promise.all(
      populated.map(async (item) => {
        const matchData = await calculateSmartMatchScore(item, req.user || null);
        return {
          ...item,
          smartMatch: matchData,
        };
      })
    );

    if (sortBy === 'smart_match') {
      listingsWithScores.sort((a, b) => b.smartMatch.score - a.smartMatch.score);
    }

    res.json({
      success: true,
      count,
      total,
      page: pageNum,
      totalPages,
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
    let listing = await FoodListing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Food listing not found.' });
    }

    // Auto expire check
    if (toDate(listing.availableUntil) < new Date() && listing.status === 'AVAILABLE') {
      listing = await FoodListing.updateById(listing._id, { status: 'EXPIRED' });
    }

    listing = await populateField(
      listing,
      'donor',
      COLLECTIONS.USERS,
      ['name', 'email', 'phone', 'organizationName', 'organizationType', 'address']
    );

    const donorId = listing.donor?._id || listing.donor;
    const isOwner = req.user && req.user.id === donorId;
    const isAdmin = req.user && req.user.role === 'admin';
    let isApprovedRecipient = false;

    if (req.user && req.user.role === 'recipient') {
      const reqs = await FoodRequest.findAll([['listing', '==', listing._id]]);
      isApprovedRecipient = reqs.some(
        (r) =>
          r.recipient === req.user.id &&
          ['APPROVED', 'COLLECTED', 'COMPLETED'].includes(r.status)
      );
    }

    if (!isOwner && !isAdmin && !isApprovedRecipient && listing.donor) {
      listing.donor = {
        _id: listing.donor._id,
        id: listing.donor.id,
        name: listing.donor.name,
        organizationName: listing.donor.organizationName,
        organizationType: listing.donor.organizationType,
        address: {
          city: listing.donor.address?.city || listing.pickupLocation?.city,
          state: listing.donor.address?.state || listing.pickupLocation?.state,
        },
      };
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

    if (listing.donor !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only edit your own listings.',
      });
    }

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

    const updates = {};
    if (foodName) updates.foodName = foodName;
    if (category) updates.category = category;
    if (description !== undefined) updates.description = description;
    if (quantity) {
      const qty = Number(quantity);
      updates.quantity = qty;
      if (listing.remainingQuantity > qty) {
        updates.remainingQuantity = qty;
      }
    }
    if (unit) updates.unit = unit;
    if (availableUntil) updates.availableUntil = new Date(availableUntil);
    if (pickupLocation) {
      updates.pickupLocation = { ...listing.pickupLocation, ...pickupLocation };
    }
    if (foodCondition) updates.foodCondition = foodCondition;
    if (image !== undefined) updates.image = image;
    if (status && ['AVAILABLE', 'DRAFT', 'CANCELLED'].includes(status)) {
      updates.status = status;
    }

    const updated = await FoodListing.updateById(listing._id, updates);

    res.json({
      success: true,
      message: 'Listing updated successfully.',
      listing: updated,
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

    if (listing.donor !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized: You can only cancel your own listings.',
      });
    }

    await FoodListing.updateById(listing._id, { status: 'CANCELLED' });
    await FoodRequest.cancelPendingByListing(listing._id, 'Listing cancelled by donor');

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
