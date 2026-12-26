const User = require('../models/User');
const FoodListing = require('../models/FoodListing');
const FoodRequest = require('../models/FoodRequest');
const Redistribution = require('../models/Redistribution');
const Reward = require('../models/Reward');
const RewardRule = require('../models/RewardRule');
const AdminLog = require('../models/AdminLog');
const SystemSetting = require('../models/SystemSetting');
const {
  COLLECTIONS,
  toDate,
  populateField,
  matchesSearch,
  sortDocs,
  paginateDocs,
} = require('../config/firestoreHelpers');
const { logAdminAction } = require('../services/auditService');
const { reverseReward } = require('../services/rewardService');

// @desc    Admin dashboard summary & charts
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
const getAdminDashboard = async (req, res, next) => {
  try {
    const [users, listings, requests, redistributions, rewards] = await Promise.all([
      User.findAll(),
      FoodListing.findAll(),
      FoodRequest.findAll(),
      Redistribution.findAll(),
      Reward.findAll(),
    ]);

    const totalUsers = users.length;
    const totalDonors = users.filter((u) => u.role === 'donor').length;
    const totalRecipients = users.filter((u) => u.role === 'recipient').length;
    const activeVolunteers = users.filter((u) => u.role === 'volunteer' && u.status === 'active').length;

    const activeListings = listings.filter((l) => ['AVAILABLE', 'REQUESTED'].includes(l.status)).length;
    const pendingRequests = requests.filter((r) => r.status === 'PENDING').length;
    const completedRedistributionsList = redistributions.filter((r) => r.status === 'COMPLETED');
    const completedRedistributions = completedRedistributionsList.length;

    const totalFoodRedistributed = completedRedistributionsList.reduce(
      (sum, r) => sum + Number(r.quantity || 0),
      0
    );

    const totalRewardPoints = rewards
      .filter((r) => r.status === 'AWARDED')
      .reduce((sum, r) => sum + Number(r.points || 0), 0);

    // Category breakdown
    const categoryMap = new Map();
    for (const item of listings) {
      const key = item.category || 'Other';
      const current = categoryMap.get(key) || { category: key, count: 0, totalQuantity: 0 };
      current.count += 1;
      current.totalQuantity += Number(item.quantity || 0);
      categoryMap.set(key, current);
    }
    const categoryStats = Array.from(categoryMap.values());

    // Request status distribution
    const requestStatusMap = new Map();
    for (const reqItem of requests) {
      const key = reqItem.status || 'PENDING';
      requestStatusMap.set(key, (requestStatusMap.get(key) || 0) + 1);
    }
    const requestStatusStats = Array.from(requestStatusMap.entries()).map(([status, count]) => ({
      status,
      count,
    }));

    // Redistribution status comparison
    const redistributionStatusMap = new Map();
    for (const r of redistributions) {
      const key = r.status || 'SCHEDULED';
      redistributionStatusMap.set(key, (redistributionStatusMap.get(key) || 0) + 1);
    }
    const redistributionStatusStats = Array.from(redistributionStatusMap.entries()).map(
      ([status, count]) => ({ status, count })
    );

    // Monthly redistribution activity (last 6 months)
    const monthlyMap = new Map();
    for (const r of redistributions) {
      const d = toDate(r.createdAt) || new Date();
      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const key = `${year}-${String(month).padStart(2, '0')}`;
      const current = monthlyMap.get(key) || { year, month, count: 0, quantity: 0 };
      current.count += 1;
      current.quantity += Number(r.quantity || 0);
      monthlyMap.set(key, current);
    }
    const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedMonthly = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([, m]) => ({
        name: `${monthNames[m.month]} ${m.year}`,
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
    const [requests, users, redistributions] = await Promise.all([
      FoodRequest.findAll(),
      User.findAll(),
      Redistribution.findAll(),
    ]);

    const totalRequests = requests.length;
    const completedRequests = requests.filter((r) => r.status === 'COMPLETED').length;
    const completionRate = totalRequests > 0 ? ((completedRequests / totalRequests) * 100).toFixed(1) : 0;

    const activeDonors = users.filter((u) => u.role === 'donor' && u.status === 'active').length;
    const activeRecipients = users.filter((u) => u.role === 'recipient' && u.status === 'active').length;

    const approvedRequests = requests.filter((r) => r.approvalTime && r.requestTime);
    let avgResponseTimeHours = 'Insufficient data';
    if (approvedRequests.length > 0) {
      const totalHours = approvedRequests.reduce((acc, reqItem) => {
        const diff = (toDate(reqItem.approvalTime) - toDate(reqItem.requestTime)) / (1000 * 60 * 60);
        return acc + (diff > 0 ? diff : 0);
      }, 0);
      avgResponseTimeHours = (totalHours / approvedRequests.length).toFixed(1) + ' hrs';
    }

    const totalRescuedUnits = redistributions
      .filter((r) => r.status === 'COMPLETED')
      .reduce((sum, r) => sum + Number(r.quantity || 0), 0);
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
    let items = await User.findAll();

    if (role && role !== 'ALL') items = items.filter((u) => u.role === role);
    if (status && status !== 'ALL') items = items.filter((u) => u.status === status);
    if (search && search.trim() !== '') {
      items = items.filter((u) => matchesSearch(u, search, ['name', 'email', 'organizationName']));
    }

    items = sortDocs(items, 'createdAt', 'desc');
    const { items: users, count, total, page: pageNum, totalPages } = paginateDocs(items, page, limit);

    res.json({
      success: true,
      count,
      total,
      page: pageNum,
      totalPages,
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

    if (user._id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Administrators cannot suspend their own account.' });
    }

    const updatedUser = await User.updateById(user._id, { status });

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
      user: updatedUser,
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
    const updatedUser = await User.updateById(user._id, { role });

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
      user: updatedUser,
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
    let items = await FoodListing.findAll();

    if (status && status !== 'ALL') items = items.filter((l) => l.status === status);
    if (category && category !== 'ALL') items = items.filter((l) => l.category === category);
    if (search && search.trim() !== '') {
      items = items.filter((l) => matchesSearch(l, search, ['foodName', 'description']));
    }

    items = sortDocs(items, 'createdAt', 'desc');
    const { items: pageItems, count, total, page: pageNum, totalPages } = paginateDocs(items, page, limit);
    const listings = await populateField(pageItems, 'donor', COLLECTIONS.USERS, [
      'name',
      'email',
      'organizationName',
      'phone',
    ]);

    res.json({
      success: true,
      count,
      total,
      page: pageNum,
      totalPages,
      listings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin moderate listing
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
    const updated = await FoodListing.updateById(listing._id, { status });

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
      listing: updated,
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
    let items = await FoodRequest.findAll(status && status !== 'ALL' ? [['status', '==', status]] : []);

    items = sortDocs(items, 'createdAt', 'desc');
    const { items: pageItems, count, total, page: pageNum, totalPages } = paginateDocs(items, page, limit);
    let requests = await populateField(pageItems, 'listing', COLLECTIONS.FOOD_LISTINGS, [
      'foodName',
      'category',
      'quantity',
      'unit',
    ]);
    requests = await populateField(requests, 'recipient', COLLECTIONS.USERS, [
      'name',
      'email',
      'phone',
      'organizationName',
    ]);
    requests = await populateField(requests, 'donor', COLLECTIONS.USERS, [
      'name',
      'email',
      'phone',
      'organizationName',
    ]);

    res.json({
      success: true,
      count,
      total,
      page: pageNum,
      totalPages,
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
    let items = await Redistribution.findAll(status && status !== 'ALL' ? [['status', '==', status]] : []);

    items = sortDocs(items, 'createdAt', 'desc');
    const { items: pageItems, count, total, page: pageNum, totalPages } = paginateDocs(items, page, limit);
    let redistributions = await populateField(pageItems, 'listing', COLLECTIONS.FOOD_LISTINGS, [
      'foodName',
      'category',
    ]);
    redistributions = await populateField(redistributions, 'donor', COLLECTIONS.USERS, [
      'name',
      'email',
      'phone',
    ]);
    redistributions = await populateField(redistributions, 'recipient', COLLECTIONS.USERS, [
      'name',
      'email',
      'phone',
      'organizationName',
    ]);
    redistributions = await populateField(redistributions, 'volunteer', COLLECTIONS.USERS, [
      'name',
      'email',
      'phone',
    ]);

    res.json({
      success: true,
      count,
      total,
      page: pageNum,
      totalPages,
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
    const rules = sortDocs(await RewardRule.findAll(), 'createdAt', 'desc');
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

    const exists = await RewardRule.findByRuleKey(ruleKey);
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

    const updates = {};
    if (name) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (points !== undefined) updates.points = Number(points);
    if (targetRole) updates.targetRole = targetRole;
    if (isActive !== undefined) updates.isActive = isActive;

    const updated = await RewardRule.updateById(rule._id, updates);

    await logAdminAction({
      adminId: req.user.id,
      action: 'REWARD_RULE_UPDATED',
      targetType: 'RewardRule',
      targetId: rule._id,
      description: `Updated reward rule ${updated.name} to ${updated.points} pts (Active: ${updated.isActive})`,
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Reward rule updated.', rule: updated });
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
      return res.status(400).json({
        success: false,
        message: 'Cannot delete default system rules. Disable it instead.',
      });
    }

    await RewardRule.deleteById(rule._id);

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
    let items = await Reward.findAll(status && status !== 'ALL' ? [['status', '==', status]] : []);

    items = sortDocs(items, 'createdAt', 'desc');
    const { items: pageItems, count, total, page: pageNum, totalPages } = paginateDocs(items, page, limit);
    let rewards = await populateField(pageItems, 'user', COLLECTIONS.USERS, ['name', 'email', 'role']);
    rewards = await populateField(rewards, 'reversedBy', COLLECTIONS.USERS, ['name', 'email']);

    res.json({
      success: true,
      count,
      total,
      page: pageNum,
      totalPages,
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
    let items = await AdminLog.findAll(action && action !== 'ALL' ? [['action', '==', action]] : []);

    if (search && search.trim() !== '') {
      items = items.filter((l) => matchesSearch(l, search, ['description']));
    }

    items = sortDocs(items, 'createdAt', 'desc');
    const { items: pageItems, count, total, page: pageNum, totalPages } = paginateDocs(items, page, limit);
    const logs = await populateField(pageItems, 'admin', COLLECTIONS.USERS, ['name', 'email']);

    res.json({
      success: true,
      count,
      total,
      page: pageNum,
      totalPages,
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
    let settings = await SystemSetting.getByKey('global_config');
    if (!settings) {
      settings = await SystemSetting.upsert('global_config', {});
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

    const updates = {};
    if (platformName) updates.platformName = platformName;
    if (matchingWeights) updates.matchingWeights = matchingWeights;
    if (allowPublicRegistration !== undefined) updates.allowPublicRegistration = allowPublicRegistration;
    if (supportEmail) updates.supportEmail = supportEmail;

    const settings = await SystemSetting.upsert('global_config', updates);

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
