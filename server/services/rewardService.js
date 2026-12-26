const { getDb, FieldValue } = require('../config/firebase');
const {
  COLLECTIONS,
  serializeDoc,
  stripSensitiveUserFields,
} = require('../config/firestoreHelpers');
const RewardRule = require('../models/RewardRule');
const User = require('../models/User');
const { createNotification } = require('./notificationService');

/**
 * Award reward points based on active rules using a Firestore transaction.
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
    const db = getDb();

    // 1. Lookup rule points from Firestore configuration
    let points = fallbackPoints;
    let ruleName = reason;
    const rule = await RewardRule.findByRuleKey(ruleKey);
    if (rule && rule.isActive) {
      points = rule.points;
      ruleName = rule.name;
    }

    // 2. Atomically verify no duplicate reward, insert reward, and increment user balance
    // Use a deterministic document ID when transactionId is present so duplicates are impossible
    const rewardRef = transactionId
      ? db.collection(COLLECTIONS.REWARDS).doc(`${userId}_${transactionId}_${ruleKey}`)
      : db.collection(COLLECTIONS.REWARDS).doc();
    const userRef = db.collection(COLLECTIONS.USERS).doc(userId);

    const txResult = await db.runTransaction(async (tx) => {
      if (transactionId) {
        const existingSnap = await tx.get(rewardRef);
        if (existingSnap.exists) {
          const existing = serializeDoc(existingSnap);
          if (['AWARDED', 'VERIFIED'].includes(existing.status)) {
            return { alreadyAwarded: true, reward: existing };
          }
        }
      }

      const userSnap = await tx.get(userRef);
      const currentPoints = userSnap.exists ? Number(userSnap.data().rewardPoints || 0) : 0;
      const now = new Date();
      const rewardData = {
        user: userId,
        points,
        reason: reason || ruleName,
        ruleKey,
        transaction: transactionId,
        status: 'AWARDED',
        verifiedAt: now,
        reversalReason: '',
        reversedBy: null,
        reversedAt: null,
        createdAt: now,
        updatedAt: now,
      };

      tx.set(rewardRef, rewardData);
      if (userSnap.exists) {
        tx.update(userRef, {
          rewardPoints: FieldValue.increment(points),
          updatedAt: now,
        });
      }

      return {
        alreadyAwarded: false,
        reward: { ...rewardData, _id: rewardRef.id, id: rewardRef.id },
        newBalance: currentPoints + points,
      };
    });

    if (txResult.alreadyAwarded) {
      return {
        success: false,
        alreadyAwarded: true,
        reward: txResult.reward,
        message: 'Reward points have already been granted for this activity.',
      };
    }

    // 3. Notify the user
    await createNotification({
      userId,
      title: '🌟 Reward Points Earned!',
      type: 'REWARD_AWARDED',
      message: `You earned +${points} reward points for: ${reason || ruleName}. Current balance: ${txResult.newBalance} pts.`,
      data: {
        rewardId: txResult.reward._id,
        transactionId,
        points,
      },
    });

    // 4. Check for milestone achievement
    await checkAndAwardMilestone(userId);

    return {
      success: true,
      reward: txResult.reward,
      pointsAwarded: points,
      newBalance: txResult.newBalance,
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
    const db = getDb();
    const user = await User.findById(userId);
    if (!user) return;

    if ((user.rewardPoints || 0) >= 100) {
      const milestoneDocId = `${userId}_CENTURY_MILESTONE`;
      const rewardRef = db.collection(COLLECTIONS.REWARDS).doc(milestoneDocId);
      const userRef = db.collection(COLLECTIONS.USERS).doc(userId);
      const milestoneRule = await RewardRule.findByRuleKey('MILESTONE_100');
      const bonus = milestoneRule && milestoneRule.isActive ? milestoneRule.points : 25;

      const awarded = await db.runTransaction(async (tx) => {
        const existingSnap = await tx.get(rewardRef);
        if (existingSnap.exists) return false;
        const now = new Date();
        tx.set(rewardRef, {
          user: userId,
          points: bonus,
          reason: 'Achievement Unlocked: Century Impact Milestone (100+ Total Points)',
          ruleKey: 'CENTURY_MILESTONE',
          transaction: null,
          status: 'AWARDED',
          verifiedAt: now,
          reversalReason: '',
          reversedBy: null,
          reversedAt: null,
          createdAt: now,
          updatedAt: now,
        });
        tx.update(userRef, {
          rewardPoints: FieldValue.increment(bonus),
          updatedAt: now,
        });
        return true;
      });

      if (awarded) {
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
 * Admin reward reversal with audited reason (atomic transaction)
 */
const reverseReward = async ({ rewardId, adminId, reason }) => {
  const db = getDb();
  const rewardRef = db.collection(COLLECTIONS.REWARDS).doc(rewardId);

  const { reward, userId, newTotal } = await db.runTransaction(async (tx) => {
    const rewardSnap = await tx.get(rewardRef);
    if (!rewardSnap.exists) {
      const err = new Error('Reward record not found');
      err.statusCode = 404;
      throw err;
    }

    const current = serializeDoc(rewardSnap);
    if (current.status === 'REVERSED') {
      const err = new Error('This reward has already been reversed');
      err.statusCode = 400;
      throw err;
    }

    const now = new Date();
    const reversalReason = reason || 'Reversed by administrative review';
    tx.update(rewardRef, {
      status: 'REVERSED',
      reversalReason,
      reversedBy: adminId,
      reversedAt: now,
      updatedAt: now,
    });

    const userRef = db.collection(COLLECTIONS.USERS).doc(current.user);
    const userSnap = await tx.get(userRef);
    let updatedBalance = null;
    if (userSnap.exists) {
      const currentPoints = Number(userSnap.data().rewardPoints || 0);
      updatedBalance = Math.max(0, currentPoints - Number(current.points || 0));
      tx.update(userRef, {
        rewardPoints: updatedBalance,
        updatedAt: now,
      });
    }

    return {
      reward: {
        ...current,
        status: 'REVERSED',
        reversalReason,
        reversedBy: adminId,
        reversedAt: now,
      },
      userId: userSnap.exists ? current.user : null,
      newTotal: updatedBalance,
    };
  });

  if (userId) {
    await createNotification({
      userId,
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
  stripSensitiveUserFields,
};
