const mongoose = require('mongoose');
const FoodRequest = require('../models/FoodRequest');
const User = require('../models/User');
const { logAdminAction } = require('../services/auditService');
const {
  DEFAULT_WEEKLY_REQUEST_LIMIT,
  getIndianWeek,
  getRecipientWeeklyUsage,
} = require('../services/weeklyRequestService');

const getWeeklyRequestManagement = async (req, res, next) => {
  try {
    const week = getIndianWeek();
    const recipients = await User.find({ role: 'recipient' })
      .select('name email organizationName organizationType weeklyRequestLimit weeklyRequestUsage')
      .sort({ organizationName: 1, name: 1 })
      .lean();
    const usageCounts = await FoodRequest.aggregate([
      {
        $match: {
          recipient: { $in: recipients.map((recipient) => recipient._id) },
          requestTime: { $gte: week.weekStart, $lt: week.nextReset },
        },
      },
      { $group: { _id: '$recipient', used: { $sum: 1 } } },
    ]);
    const weeklyRequests = await FoodRequest.find({
      recipient: { $in: recipients.map((recipient) => recipient._id) },
      requestTime: { $gte: week.weekStart, $lt: week.nextReset },
    })
      .select('recipient listing status requestedQuantity requestTime rejectionReason')
      .populate('listing', 'foodName unit')
      .populate('recipient', 'name email organizationName')
      .sort({ requestTime: -1 })
      .lean();

    const counts = new Map(usageCounts.map((entry) => [entry._id.toString(), entry.used]));

    const entries = recipients.map((recipient) => {
      const fallbackLimit = Number.isInteger(recipient.weeklyRequestLimit)
        ? recipient.weeklyRequestLimit
        : DEFAULT_WEEKLY_REQUEST_LIMIT;
      const used = counts.get(recipient._id.toString()) || 0;
      return {
        id: recipient._id,
        name: recipient.name,
        email: recipient.email,
        organizationName: recipient.organizationName,
        organizationType: recipient.organizationType,
        limit: fallbackLimit,
        used,
        remaining: Math.max(0, fallbackLimit - used),
        reached: used >= fallbackLimit,
      };
    });

    res.json({
      success: true,
      week: {
        weekStart: week.weekStart.toISOString(),
        weekStartDate: week.weekStartDate,
        nextReset: week.nextReset.toISOString(),
        timeZone: 'Asia/Kolkata',
      },
      recipients: entries,
      requests: weeklyRequests,
    });
  } catch (error) {
    next(error);
  }
};

const updateRecipientWeeklyRequestLimit = async (req, res, next) => {
  try {
    const limit = Number(req.body.limit);
    if (!Number.isInteger(limit) || limit < 0 || limit > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Weekly request limit must be a whole number between 0 and 1000.',
      });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Valid recipient ID is required.' });
    }

    const recipient = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'recipient' },
      { $set: { weeklyRequestLimit: limit } },
      { new: true, runValidators: true }
    ).select('name email organizationName weeklyRequestLimit weeklyRequestUsage');
    if (!recipient) {
      return res.status(404).json({ success: false, message: 'Recipient not found.' });
    }

    await logAdminAction({
      adminId: req.user.id,
      action: 'WEEKLY_REQUEST_LIMIT_UPDATED',
      targetType: 'User',
      targetId: recipient._id,
      description: `Weekly food request limit set to ${limit} for recipient ${recipient.email}.`,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: `Weekly request limit updated to ${limit}.`,
      recipient: {
        id: recipient._id,
        name: recipient.name,
        email: recipient.email,
        organizationName: recipient.organizationName,
        limit: recipient.weeklyRequestLimit,
        ...getRecipientWeeklyUsage(recipient),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWeeklyRequestManagement,
  updateRecipientWeeklyRequestLimit,
};
