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
      const totalDonations = await FoodListing.countDocuments({ donor: user._id });
      const activeDonations = await FoodListing.countDocuments({
        donor: user._id,
        status: { $in: ['AVAILABLE', 'REQUESTED', 'APPROVED'] },
      });
      const completedDonations = await Redistribution.countDocuments({
        donor: user._id,
        status: 'COMPLETED',
      });
      stats = { totalDonations, activeDonations, completedDonations };
    } else if (user.role === 'recipient') {
      const totalRequests = await FoodRequest.countDocuments({ recipient: user._id });
      const pendingRequests = await FoodRequest.countDocuments({
        recipient: user._id,
        status: 'PENDING',
      });
      const completedRequests = await FoodRequest.countDocuments({
        recipient: user._id,
        status: 'COMPLETED',
      });
      stats = { totalRequests, pendingRequests, completedRequests };
    } else if (user.role === 'volunteer') {
      const assignedTasks = await Redistribution.countDocuments({ volunteer: user._id });
      const completedTasks = await Redistribution.countDocuments({
        volunteer: user._id,
        status: 'COMPLETED',
      });
      stats = { assignedTasks, completedTasks };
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

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (organizationName !== undefined) user.organizationName = organizationName;
    if (organizationType) user.organizationType = organizationType;
    if (address) {
      user.address = {
        ...user.address,
        ...address,
      };
    }
    if (preferences) {
      user.preferences = {
        ...user.preferences,
        ...preferences,
      };
    }

    await user.save();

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
