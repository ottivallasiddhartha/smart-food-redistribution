const Reward = require('../models/Reward');
const User = require('../models/User');

// @desc    Get current user rewards overview
// @route   GET /api/rewards
// @access  Private
const getMyRewards = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('rewardPoints name');

    // Aggregate total points earned historically
    const earnedAgg = await Reward.aggregate([
      { $match: { user: req.user._id, status: 'AWARDED' } },
      { $group: { _id: null, totalEarned: { $sum: '$points' } } },
    ]);
    const totalEarned = earnedAgg.length > 0 ? earnedAgg[0].totalEarned : 0;

    // Recent reward transactions
    const recentRewards = await Reward.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('transaction', 'quantity unit');

    // Milestones definition & progress
    const points = user.rewardPoints || 0;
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
    const query = { user: req.user.id };

    if (status && status !== 'ALL') {
      query.status = status;
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const total = await Reward.countDocuments(query);
    const history = await Reward.find(query)
      .populate('transaction', 'quantity unit scheduledTime handoverTime')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      count: history.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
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
