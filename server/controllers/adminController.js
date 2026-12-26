const User = require('../models/User');
const FoodListing = require('../models/FoodListing');
const FoodRequest = require('../models/FoodRequest');
const Redistribution = require('../models/Redistribution');
const Reward = require('../models/Reward');
const RewardRule = require('../models/RewardRule');
const AdminLog = require('../models/AdminLog');
const SystemSetting = require('../models/SystemSetting');
const { logAdminAction } = require('../services/auditService');
const { reverseReward } = require('../services/rewardService');

// @desc    Admin dashboard summary & charts
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
const getAdminDashboard = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalDonors = await User.countDocuments({ role: 'donor' });
    const totalRecipients = await User.countDocuments({ role: 'recipient' });
    const activeVolunteers = await User.countDocuments({ role: 'volunteer', status: 'active' });

    const activeListings = await FoodListing.countDocuments({ status: { $in: ['AVAILABLE', 'REQUESTED'] } });
    const pendingRequests = await FoodRequest.countDocuments({ status: 'PENDING' });
    const completedRedistributions = await Redistribution.countDocuments({ status: 'COMPLETED' });

    // Aggregate total quantity redistributed
    const quantityAgg = await Redistribution.aggregate([
      { $match: { status: 'COMPLETED' } },
      { $group: { _id: null, totalQty: { $sum: '$quantity' } } },
    ]);
    const totalFoodRedistributed = quantityAgg.length > 0 ? quantityAgg[0].totalQty : 0;

    // Aggregate total reward points awarded
    const rewardAgg = await Reward.aggregate([
      { $match: { status: 'AWARDED' } },
      { $group: { _id: null, totalPoints: { $sum: '$points' } } },
    ]);
    const totalRewardPoints = rewardAgg.length > 0 ? rewardAgg[0].totalPoints : 0;

    // Category breakdown
    const categoryStats = await FoodListing.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 }, totalQuantity: { $sum: '$quantity' } } },
      { $project: { category: '$_id', count: 1, totalQuantity: 1, _id: 0 } },
    ]);

    // Request status distribution
    const requestStatusStats = await FoodRequest.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { status: '$_id', count: 1, _id: 0 } },
    ]);

    // Redistribution status comparison (completed vs cancelled vs active)
    const redistributionStatusStats = await Redistribution.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { status: '$_id', count: 1, _id: 0 } },
    ]);

    // Monthly redistribution activity (last 6 months)
    const monthlyRedistributions = await Redistribution.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
          quantity: { $sum: '$quantity' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 6 },
    ]);

    // Format monthly data
    const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedMonthly = monthlyRedistributions.map((m) => ({
      name: `${monthNames[m._id.month]} ${m._id.year}`,
      redistributions: m.count,
      quantity: m.quantity,
    }));

    res.json({
      success: true,
      summary: {
        totalUsers,
        totalDonors,
        totalRecipients,
        activeVolunteers,
        activeListings,
        pendingRequests,
        completedRedistributions,
        totalFoodRedistributed,
        totalRewardPoints,
      },
      charts: {
        categoryStats,
        requestStatusStats,
        redistributionStatusStats,
        monthlyRedistributions: formattedMonthly,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin deep analytics
// @route   GET /api/admin/analytics
// @access  Private (Admin)
const getAdminAnalytics = async (req, res, next) => {
  try {
    const totalRequests = await FoodRequest.countDocuments();
    const completedRequests = await FoodRequest.countDocuments({ status: 'COMPLETED' });
    const completionRate = totalRequests > 0 ? ((completedRequests / totalRequests) * 100).toFixed(1) : 0;

    const activeDonors = await User.countDocuments({ role: 'donor', status: 'active' });
    const activeRecipients = await User.countDocuments({ role: 'recipient', status: 'active' });

    // Calculate average response time (from requestTime to approvalTime in hours)
    const approvedRequests = await FoodRequest.find({
      approvalTime: { $exists: true, $ne: null },
    }).select('requestTime approvalTime');

    let avgResponseTimeHours = 'Insufficient data';
    if (approvedRequests.length > 0) {
      const totalHours = approvedRequests.reduce((acc, req) => {
        const diff = (new Date(req.approvalTime) - new Date(req.requestTime)) / (1000 * 60 * 60);
        return acc + (diff > 0 ? diff : 0);
      }, 0);
      avgResponseTimeHours = (totalHours / approvedRequests.length).toFixed(1) + ' hrs';
    }

    // Waste diversion indicator (based on completed quantities in kg/portions)
    const completedItems = await Redistribution.aggregate([
      { $match: { status: 'COMPLETED' } },
      { $group: { _id: null, totalRescued: { $sum: '$quantity' } } },
    ]);
    const totalRescuedUnits = completedItems.length > 0 ? completedItems[0].totalRescued : 0;
    const wasteDiversionKgEst = totalRescuedUnits > 0 ? (totalRescuedUnits * 0.45).toFixed(1) + ' kg' : 'Insufficient data';

    res.json({
      success: true,
      analytics: {
        foodRedistributed: totalRescuedUnits,
        successfulRedistributions: completedRequests,
        activeDonors,
        activeRecipients,
        requestCompletionRate: `${completionRate}%`,
        avgResponseTime: avgResponseTimeHours,
        wasteDiversionKg: wasteDiversionKgEst,
        hasData: totalRequests > 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin get users with search and filter
// @route   GET /api/admin/users
// @access  Private (Admin)
const getUsers = async (req, res, next) => {
  try {
    const { search, role, status, page = 1, limit = 20 } = req.query;
    const query = {};

    if (role && role !== 'ALL') query.role = role;
    if (status && status !== 'ALL') query.status = status;
    if (search && search.trim() !== '') {
      query.$or = [
        { name: { $regex: search.trim(), $options: 'i' } },
        { email: { $regex: search.trim(), $options: 'i' } },
        { organizationName: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      count: users.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      users,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin update user status (activate / suspend)
// @route   PUT /api/admin/users/:id/status
// @access  Private (Admin)
const updateUserStatus = async (req, res, next) => {
  try {
    const { status, reason } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Prevent suspending oneself
    if (user._id.toString() === req.user.id) {
      return res.status(400).json({ success: false, message: 'Administrators cannot suspend their own account.' });
    }

    user.status = status;
    await user.save();

    await logAdminAction({
      adminId: req.user.id,
      action: status === 'suspended' ? 'USER_SUSPENDED' : 'USER_ACTIVATED',
      targetType: 'User',
      targetId: user._id,
      description: `User ${user.email} status changed to ${status}. Reason: ${reason || 'Administrative action'}`,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: `User account is now ${status}.`,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin change user role
// @route   PUT /api/admin/users/:id/role
// @access  Private (Admin)
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!['donor', 'recipient', 'volunteer', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role specified.' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const oldRole = user.role;
    user.role = role;
    await user.save();

    await logAdminAction({
      adminId: req.user.id,
      action: 'ROLE_CHANGED',
      targetType: 'User',
      targetId: user._id,
      description: `User ${user.email} role changed from ${oldRole} to ${role}.`,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: `User role successfully updated to ${role}.`,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin get all listings
// @route   GET /api/admin/listings
// @access  Private (Admin)
const getAllListings = async (req, res, next) => {
  try {
    const { search, status, category, page = 1, limit = 20 } = req.query;
    const query = {};

    if (status && status !== 'ALL') query.status = status;
    if (category && category !== 'ALL') query.category = category;
    if (search && search.trim() !== '') {
      query.$or = [
        { foodName: { $regex: search.trim(), $options: 'i' } },
        { description: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const total = await FoodListing.countDocuments(query);
    const listings = await FoodListing.find(query)
      .populate('donor', 'name email organizationName phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      count: listings.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      listings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin moderate listing (e.g. cancel inappropriate item)
// @route   PUT /api/admin/listings/:id/moderate
// @access  Private (Admin)
const moderateListing = async (req, res, next) => {
  try {
    const { status, reason } = req.body;
    const listing = await FoodListing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    const oldStatus = listing.status;
    listing.status = status;
    await listing.save();

    await logAdminAction({
      adminId: req.user.id,
      action: status === 'CANCELLED' ? 'LISTING_CANCELLED' : 'LISTING_MODERATED',
      targetType: 'FoodListing',
      targetId: listing._id,
      description: `Listing '${listing.foodName}' moderated from ${oldStatus} to ${status}. Reason: ${reason || 'Admin review'}`,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: `Listing status updated to ${status}.`,
      listing,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin get all requests
// @route   GET /api/admin/requests
// @access  Private (Admin)
const getAllRequests = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status && status !== 'ALL') query.status = status;

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const total = await FoodRequest.countDocuments(query);
    const requests = await FoodRequest.find(query)
      .populate('listing', 'foodName category quantity unit')
      .populate('recipient', 'name email phone organizationName')
      .populate('donor', 'name email phone organizationName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      count: requests.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      requests,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin get all redistributions
// @route   GET /api/admin/redistributions
// @access  Private (Admin)
const getAllRedistributions = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status && status !== 'ALL') query.status = status;

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const total = await Redistribution.countDocuments(query);
    const redistributions = await Redistribution.find(query)
      .populate('listing', 'foodName category')
      .populate('donor', 'name email phone')
      .populate('recipient', 'name email phone organizationName')
      .populate('volunteer', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      count: redistributions.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      redistributions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin get reward rules
// @route   GET /api/admin/reward-rules
// @access  Private (Admin)
const getRewardRules = async (req, res, next) => {
  try {
    const rules = await RewardRule.find().sort({ createdAt: -1 });
    res.json({ success: true, count: rules.length, rules });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin create reward rule
// @route   POST /api/admin/reward-rules
// @access  Private (Admin)
const createRewardRule = async (req, res, next) => {
  try {
    const { ruleKey, name, description, points, targetRole, isActive } = req.body;

    const exists = await RewardRule.findOne({ ruleKey });
    if (exists) {
      return res.status(400).json({ success: false, message: 'Rule with this key already exists.' });
    }

    const rule = await RewardRule.create({
      ruleKey,
      name,
      description: description || '',
      points: Number(points),
      targetRole: targetRole || 'all',
      isActive: isActive !== undefined ? isActive : true,
    });

    await logAdminAction({
      adminId: req.user.id,
      action: 'REWARD_RULE_CREATED',
      targetType: 'RewardRule',
      targetId: rule._id,
      description: `Created reward rule ${rule.name} (${rule.points} pts)`,
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, message: 'Reward rule created.', rule });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin update reward rule
// @route   PUT /api/admin/reward-rules/:id
// @access  Private (Admin)
const updateRewardRule = async (req, res, next) => {
  try {
    const { name, description, points, targetRole, isActive } = req.body;
    const rule = await RewardRule.findById(req.params.id);

    if (!rule) {
      return res.status(404).json({ success: false, message: 'Reward rule not found' });
    }

    if (name) rule.name = name;
    if (description !== undefined) rule.description = description;
    if (points !== undefined) rule.points = Number(points);
    if (targetRole) rule.targetRole = targetRole;
    if (isActive !== undefined) rule.isActive = isActive;

    await rule.save();

    await logAdminAction({
      adminId: req.user.id,
      action: 'REWARD_RULE_UPDATED',
      targetType: 'RewardRule',
      targetId: rule._id,
      description: `Updated reward rule ${rule.name} to ${rule.points} pts (Active: ${rule.isActive})`,
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Reward rule updated.', rule });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin delete reward rule
// @route   DELETE /api/admin/reward-rules/:id
// @access  Private (Admin)
const deleteRewardRule = async (req, res, next) => {
  try {
    const rule = await RewardRule.findById(req.params.id);
    if (!rule) {
      return res.status(404).json({ success: false, message: 'Reward rule not found' });
    }

    if (rule.isSystemDefault) {
      return res.status(400).json({ success: false, message: 'Cannot delete default system rules. Disable it instead.' });
    }

    await RewardRule.findByIdAndDelete(req.params.id);

    await logAdminAction({
      adminId: req.user.id,
      action: 'REWARD_RULE_DELETED',
      targetType: 'RewardRule',
      targetId: rule._id,
      description: `Deleted reward rule ${rule.name} (${rule.ruleKey})`,
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Reward rule deleted.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin get all reward transactions
// @route   GET /api/admin/rewards
// @access  Private (Admin)
const getAllRewards = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status && status !== 'ALL') query.status = status;

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const total = await Reward.countDocuments(query);
    const rewards = await Reward.find(query)
      .populate('user', 'name email role')
      .populate('reversedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      count: rewards.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      rewards,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin reverse a reward transaction
// @route   PUT /api/admin/rewards/:id/reverse
// @access  Private (Admin)
const reverseRewardTransaction = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const reversedReward = await reverseReward({
      rewardId: req.params.id,
      adminId: req.user.id,
      reason,
    });

    await logAdminAction({
      adminId: req.user.id,
      action: 'REWARD_REVERSED',
      targetType: 'Reward',
      targetId: reversedReward._id,
      description: `Reversed reward of ${reversedReward.points} pts for user ${reversedReward.user}. Reason: ${reason || 'Administrative adjustment'}`,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: 'Reward transaction successfully reversed and user balance updated.',
      reward: reversedReward,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin get audit logs
// @route   GET /api/admin/audit-logs
// @access  Private (Admin)
const getAuditLogs = async (req, res, next) => {
  try {
    const { action, search, page = 1, limit = 25 } = req.query;
    const query = {};

    if (action && action !== 'ALL') query.action = action;
    if (search && search.trim() !== '') {
      query.description = { $regex: search.trim(), $options: 'i' };
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 25;
    const skip = (pageNum - 1) * limitNum;

    const total = await AdminLog.countDocuments(query);
    const logs = await AdminLog.find(query)
      .populate('admin', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      count: logs.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      logs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin get system settings
// @route   GET /api/admin/settings
// @access  Private (Admin)
const getSettings = async (req, res, next) => {
  try {
    let settings = await SystemSetting.findOne({ key: 'global_config' });
    if (!settings) {
      settings = await SystemSetting.create({ key: 'global_config' });
    }
    res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin update system settings
// @route   PUT /api/admin/settings
// @access  Private (Admin)
const updateSettings = async (req, res, next) => {
  try {
    const { platformName, matchingWeights, allowPublicRegistration, supportEmail } = req.body;

    // Validate matching weights sum to 100
    if (matchingWeights) {
      const sum =
        (Number(matchingWeights.availability) || 0) +
        (Number(matchingWeights.location) || 0) +
        (Number(matchingWeights.quantity) || 0) +
        (Number(matchingWeights.category) || 0) +
        (Number(matchingWeights.timing) || 0);

      if (sum !== 100) {
        return res.status(400).json({
          success: false,
          message: `Matching weights must total exactly 100%. Current sum: ${sum}%.`,
        });
      }
    }

    let settings = await SystemSetting.findOne({ key: 'global_config' });
    if (!settings) {
      settings = new SystemSetting({ key: 'global_config' });
    }

    if (platformName) settings.platformName = platformName;
    if (matchingWeights) settings.matchingWeights = matchingWeights;
    if (allowPublicRegistration !== undefined) settings.allowPublicRegistration = allowPublicRegistration;
    if (supportEmail) settings.supportEmail = supportEmail;

    await settings.save();

    await logAdminAction({
      adminId: req.user.id,
      action: 'SETTINGS_UPDATED',
      targetType: 'SystemSetting',
      targetId: settings._id,
      description: 'System configuration and smart matching weights updated.',
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: 'System settings saved successfully.',
      settings,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminDashboard,
  getAdminAnalytics,
  getUsers,
  updateUserStatus,
  updateUserRole,
  getAllListings,
  moderateListing,
  getAllRequests,
  getAllRedistributions,
  getRewardRules,
  createRewardRule,
  updateRewardRule,
  deleteRewardRule,
  getAllRewards,
  reverseRewardTransaction,
  getAuditLogs,
  getSettings,
  updateSettings,
};
