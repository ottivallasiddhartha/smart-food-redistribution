const Reward = require('../models/Reward');
const User = require('../models/User');
const {
  COLLECTIONS,
  populateField,
  sortDocs,
  paginateDocs,
} = require('../config/firestoreHelpers');

// @desc    Get current user rewards overview
// @route   GET /api/rewards
// @access  Private
const getMyRewards = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const userRewards = await Reward.findAll([['user', '==', req.user.id]]);

    const totalEarned = userRewards
      .filter((r) => r.status === 'AWARDED')
      .reduce((sum, r) => sum + Number(r.points || 0), 0);

    let recentRewards = sortDocs(userRewards, 'createdAt', 'desc').slice(0, 10);
    recentRewards = await populateField(
      recentRewards,
      'transaction',
      COLLECTIONS.REDISTRIBUTIONS,
      ['quantity', 'unit']
    );

    const points = user?.rewardPoints || 0;
    const milestoneTiers = [
      { tier: 'Bronze Contributor', target: 25, badge: '🥉' },
      { tier: 'Silver Rescuer', target: 50, badge: '🥈' },
      { tier: 'Gold Sustainability Champion', target: 100, badge: '🥇' },
      { tier: 'Platinum Food Hero', target: 250, badge: '🏆' },
      { tier: 'Diamond Community Guardian', target: 500, badge: '💎' },
    ];

    let currentTier = 'Starter';
    let nextTier = milestoneTiers[0];
    let progressPercentage = Math.min(100, Math.round((points / milestoneTiers[0].target) * 100));

    for (let i = 0; i < milestoneTiers.length; i++) {
      if (points >= milestoneTiers[i].target) {
        currentTier = milestoneTiers[i].tier;
        nextTier = milestoneTiers[i + 1] || null;
        if (nextTier) {
          const prevTarget = milestoneTiers[i].target;
          progressPercentage = Math.min(
            100,
            Math.round(((points - prevTarget) / (nextTier.target - prevTarget)) * 100)
          );
        } else {
          progressPercentage = 100;
        }
      } else {
        if (i === 0) {
          nextTier = milestoneTiers[0];
          progressPercentage = Math.min(100, Math.round((points / nextTier.target) * 100));
        }
        break;
      }
    }

    res.json({
      success: true,
      currentPoints: points,
      totalEarned,
      currentTier,
      nextTier,
      progressPercentage,
      milestones: milestoneTiers.map((m) => ({
        ...m,
        isUnlocked: points >= m.target,
      })),
      recentRewards,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get paginated reward transaction history
// @route   GET /api/rewards/history
// @access  Private
const getRewardHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    let items = await Reward.findAll([['user', '==', req.user.id]]);

    if (status && status !== 'ALL') {
      items = items.filter((r) => r.status === status);
    }

    items = sortDocs(items, 'createdAt', 'desc');
    const { items: pageItems, count, total, page: pageNum, totalPages } = paginateDocs(items, page, limit);
    const history = await populateField(
      pageItems,
      'transaction',
      COLLECTIONS.REDISTRIBUTIONS,
      ['quantity', 'unit', 'scheduledTime', 'handoverTime']
    );

    res.json({
      success: true,
      count,
      total,
      page: pageNum,
      totalPages,
      history,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyRewards,
  getRewardHistory,
};
