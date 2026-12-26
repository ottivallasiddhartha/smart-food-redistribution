const FoodRequest = require('../models/FoodRequest');
const User = require('../models/User');
const {
  COLLECTIONS,
  isValidId,
  toDate,
  populateField,
  pickFields,
  sortDocs,
} = require('../config/firestoreHelpers');
const { logAdminAction } = require('../services/auditService');
const {
  DEFAULT_WEEKLY_REQUEST_LIMIT,
  getIndianWeek,
  getRecipientWeeklyUsage,
} = require('../services/weeklyRequestService');

const getWeeklyRequestManagement = async (req, res, next) => {
  try {
    const week = getIndianWeek();
    const recipients = await User.findAll([['role', '==', 'recipient']]);
    const sortedRecipients = [...recipients].sort((a, b) => {
      const orgCmp = (a.organizationName || '').localeCompare(b.organizationName || '');
      if (orgCmp !== 0) return orgCmp;
      return (a.name || '').localeCompare(b.name || '');
    });

    const recipientIdSet = new Set(sortedRecipients.map((r) => r._id));
    const allRequests = await FoodRequest.findAll();

    const filteredRequests = allRequests.filter((r) => {
      const rt = toDate(r.requestTime);
      return recipientIdSet.has(r.recipient) && rt && rt >= week.weekStart && rt < week.nextReset;
    });

    const counts = new Map();
    for (const r of filteredRequests) {
      counts.set(r.recipient, (counts.get(r.recipient) || 0) + 1);
    }

    let weeklyRequests = filteredRequests.map((r) =>
      pickFields(r, ['recipient', 'listing', 'status', 'requestedQuantity', 'requestTime', 'rejectionReason'])
    );
    weeklyRequests = sortDocs(weeklyRequests, 'requestTime', 'desc');
    weeklyRequests = await populateField(weeklyRequests, 'listing', COLLECTIONS.FOOD_LISTINGS, ['foodName', 'unit']);
    weeklyRequests = await populateField(weeklyRequests, 'recipient', COLLECTIONS.USERS, [
      'name',
      'email',
      'organizationName',
    ]);

    const entries = sortedRecipients.map((recipient) => {
      const fallbackLimit = Number.isInteger(recipient.weeklyRequestLimit)
        ? recipient.weeklyRequestLimit
        : DEFAULT_WEEKLY_REQUEST_LIMIT;
      const used = counts.get(recipient._id) || 0;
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
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Valid recipient ID is required.' });
    }

    const existing = await User.findById(req.params.id);
    if (!existing || existing.role !== 'recipient') {
      return res.status(404).json({ success: false, message: 'Recipient not found.' });
    }

    const recipient = await User.updateById(existing._id, { weeklyRequestLimit: limit });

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
