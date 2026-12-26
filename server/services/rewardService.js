const Reward = require('../models/Reward');
const RewardRule = require('../models/RewardRule');
const User = require('../models/User');
const { createNotification } = require('./notificationService');

/**
 * Award reward points based on active rules.
 * Strictly prevents duplicate awards for the same transaction & rule key.
 */
const awardPoints = async ({
  userId,
  ruleKey,
  reason,
  transactionId = null,
  fallbackPoints = 10,
}) => {
  try {
    // 1. Duplicate check: if transactionId is provided, verify no existing reward
    if (transactionId) {
      const existing = await Reward.findOne({
        user: userId,
        transaction: transactionId,
        ruleKey,
        status: { $in: ['AWARDED', 'VERIFIED'] },
      });
      if (existing) {
        return {
          success: false,
          alreadyAwarded: true,
          reward: existing,
          message: 'Reward points have already been granted for this activity.',
        };
      }
    }

    // 2. Lookup rule points from database configuration
    let points = fallbackPoints;
    let ruleName = reason;
    const rule = await RewardRule.findOne({ ruleKey, isActive: true });
    if (rule) {
      points = rule.points;
      ruleName = rule.name;
    }

    // 3. Create the Reward transaction
    const reward = await Reward.create({
      user: userId,
      points,
      reason: reason || ruleName,
      ruleKey,
      transaction: transactionId,
      status: 'AWARDED',
      verifiedAt: new Date(),
    });

    // 4. Atomically increment user's reward points
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $inc: { rewardPoints: points } },
      { new: true }
    );

    // 5. Notify the user
    await createNotification({
      userId,
      title: '🌟 Reward Points Earned!',
      type: 'REWARD_AWARDED',
      message: `You earned +${points} reward points for: ${reason || ruleName}. Current balance: ${updatedUser?.rewardPoints || points} pts.`,
      data: {
        rewardId: reward._id,
        transactionId,
        points,
      },
    });

    // 6. Check for milestone achievement (e.g. total 50, 100, 200 points or 5 redistributions)
    await checkAndAwardMilestone(userId);

    return {
      success: true,
      reward,
      pointsAwarded: points,
      newBalance: updatedUser?.rewardPoints,
    };
  } catch (error) {
    console.error('Error awarding points:', error);
    throw error;
  }
};

/**
 * Milestone check helper
 */
const checkAndAwardMilestone = async (userId) => {
  try {
    const user = await User.findById(userId);
    if (!user) return;

    // Check if user has passed 100 points and hasn't received CENTURY_MILESTONE yet
    if (user.rewardPoints >= 100) {
      const alreadyEarned = await Reward.findOne({
        user: userId,
        ruleKey: 'CENTURY_MILESTONE',
      });
      if (!alreadyEarned) {
        const milestoneRule = await RewardRule.findOne({ ruleKey: 'MILESTONE_100', isActive: true });
        const bonus = milestoneRule?.points || 25;
        await Reward.create({
          user: userId,
          points: bonus,
          reason: 'Achievement Unlocked: Century Impact Milestone (100+ Total Points)',
          ruleKey: 'CENTURY_MILESTONE',
          status: 'AWARDED',
        });
        await User.findByIdAndUpdate(userId, { $inc: { rewardPoints: bonus } });
        await createNotification({
          userId,
          title: '🏆 Achievement Unlocked: Century Milestone!',
          type: 'REWARD_AWARDED',
          message: `Congratulations! You crossed 100 impact points and unlocked a bonus +${bonus} points!`,
        });
      }
    }
  } catch (err) {
    console.error('Milestone check error:', err.message);
  }
};

/**
 * Admin reward reversal with audited reason
 */
const reverseReward = async ({ rewardId, adminId, reason }) => {
  const reward = await Reward.findById(rewardId);
  if (!reward) {
    throw new Error('Reward record not found');
  }

  if (reward.status === 'REVERSED') {
    throw new Error('This reward has already been reversed');
  }

  reward.status = 'REVERSED';
  reward.reversalReason = reason || 'Reversed by administrative review';
  reward.reversedBy = adminId;
  reward.reversedAt = new Date();
  await reward.save();

  // Deduct points from user
  const user = await User.findById(reward.user);
  if (user) {
    const newTotal = Math.max(0, (user.rewardPoints || 0) - reward.points);
    user.rewardPoints = newTotal;
    await user.save();

    // Notify user
    await createNotification({
      userId: user._id,
      title: 'Reward Adjustment Notice',
      type: 'REWARD_REVERSED',
      message: `A previous reward of ${reward.points} points was adjusted by an administrator: ${reward.reversalReason}. Current balance: ${newTotal} pts.`,
      data: { rewardId: reward._id },
    });
  }

  return reward;
};

module.exports = {
  awardPoints,
  reverseReward,
};
