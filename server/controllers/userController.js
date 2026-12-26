const User = require('../models/User');
const FoodListing = require('../models/FoodListing');
const FoodRequest = require('../models/FoodRequest');
const Redistribution = require('../models/Redistribution');

// @desc    Get user profile with role stats
// @route   GET /api/users/profile
// @access  Private
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    let stats = {};
    if (user.role === 'donor') {
      const [donorListings, donorRedistributions] = await Promise.all([
        FoodListing.findAll([['donor', '==', user._id]]),
        Redistribution.findAll([['donor', '==', user._id]]),
      ]);
      stats = {
        totalDonations: donorListings.length,
        activeDonations: donorListings.filter((l) =>
          ['AVAILABLE', 'REQUESTED', 'APPROVED'].includes(l.status)
        ).length,
        completedDonations: donorRedistributions.filter((r) => r.status === 'COMPLETED').length,
      };
    } else if (user.role === 'recipient') {
      const reqs = await FoodRequest.findAll([['recipient', '==', user._id]]);
      stats = {
        totalRequests: reqs.length,
        pendingRequests: reqs.filter((r) => r.status === 'PENDING').length,
        completedRequests: reqs.filter((r) => r.status === 'COMPLETED').length,
      };
    } else if (user.role === 'volunteer') {
      const tasks = await Redistribution.findAll([['volunteer', '==', user._id]]);
      stats = {
        assignedTasks: tasks.length,
        completedTasks: tasks.filter((t) => t.status === 'COMPLETED').length,
      };
    }

    res.json({
      success: true,
      user,
      stats,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const {
      name,
      phone,
      organizationName,
      organizationType,
      address,
      preferences,
    } = req.body;

    const existing = await User.findById(req.user.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const updates = {};
    if (name) updates.name = name;
    if (phone) updates.phone = phone;
    if (organizationName !== undefined) updates.organizationName = organizationName;
    if (organizationType) updates.organizationType = organizationType;
    if (address) {
      updates.address = {
        ...existing.address,
        ...address,
      };
    }
    if (preferences) {
      updates.preferences = {
        ...existing.preferences,
        ...preferences,
      };
    }

    const user = await User.updateById(req.user.id, updates);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        organizationName: user.organizationName,
        organizationType: user.organizationType,
        address: user.address,
        preferences: user.preferences,
        rewardPoints: user.rewardPoints,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
};
