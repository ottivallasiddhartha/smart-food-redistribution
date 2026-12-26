const TIME_ZONE = 'Asia/Kolkata';
const DEFAULT_WEEKLY_REQUEST_LIMIT = 3;

const getIndianWeek = (date = new Date()) => {
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const parts = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const localCalendarDate = new Date(Date.UTC(year, month - 1, day, 12));
  const daysSinceMonday = (localCalendarDate.getUTCDay() + 6) % 7;
  const mondayAtUtcMidnight = Date.UTC(year, month - 1, day - daysSinceMonday);
  const weekStart = new Date(mondayAtUtcMidnight - 330 * 60 * 1000);
  const nextReset = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);

  return {
    weekStart,
    nextReset,
    weekStartDate: new Intl.DateTimeFormat('en-CA', {
      timeZone: TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(weekStart),
  };
};

const getRecipientWeeklyUsage = (user, date = new Date()) => {
  const { weekStart, nextReset, weekStartDate } = getIndianWeek(date);
  const usageWeekStart = user.weeklyRequestUsage?.weekStart;
  const used = usageWeekStart && new Date(usageWeekStart).getTime() === weekStart.getTime()
    ? user.weeklyRequestUsage.count || 0
    : 0;
  const limit = Number.isInteger(user.weeklyRequestLimit)
    ? user.weeklyRequestLimit
    : DEFAULT_WEEKLY_REQUEST_LIMIT;

  return {
    weekStart: weekStart.toISOString(),
    weekStartDate,
    nextReset: nextReset.toISOString(),
    limit,
    used,
    remaining: Math.max(0, limit - used),
    reached: used >= limit,
  };
};

const initializeWeeklyRequestUsage = async (User, FoodRequest, recipientId, date = new Date()) => {
  const { weekStart, nextReset } = getIndianWeek(date);
  const user = await User.exists({
    _id: recipientId,
    role: 'recipient',
    'weeklyRequestUsage.weekStart': weekStart,
  });
  if (user) return;

  const priorRequestCount = await FoodRequest.countDocuments({
    recipient: recipientId,
    requestTime: { $gte: weekStart, $lt: nextReset },
  });
  await User.updateOne(
    {
      _id: recipientId,
      role: 'recipient',
      'weeklyRequestUsage.weekStart': { $ne: weekStart },
    },
    {
      $set: {
        weeklyRequestUsage: {
          weekStart,
          count: priorRequestCount,
        },
      },
    }
  );
};

const reserveWeeklyRequest = async (User, FoodRequest, recipientId, date = new Date()) => {
  const { weekStart } = getIndianWeek(date);
  await initializeWeeklyRequestUsage(User, FoodRequest, recipientId, date);
  const sameWeekCount = {
    $cond: [
      { $eq: ['$weeklyRequestUsage.weekStart', weekStart] },
      { $ifNull: ['$weeklyRequestUsage.count', 0] },
      0,
    ],
  };

  const user = await User.findOneAndUpdate(
    {
      _id: recipientId,
      role: 'recipient',
      $expr: {
        $lt: [
          sameWeekCount,
          { $ifNull: ['$weeklyRequestLimit', DEFAULT_WEEKLY_REQUEST_LIMIT] },
        ],
      },
    },
    [
      {
        $set: {
          weeklyRequestUsage: {
            weekStart,
            count: { $add: [sameWeekCount, 1] },
          },
        },
      },
    ],
    { new: true }
  );

  return user ? { weekStart, user } : null;
};

const releaseWeeklyRequest = async (User, recipientId, weekStart) => {
  await User.updateOne(
    {
      _id: recipientId,
      role: 'recipient',
      'weeklyRequestUsage.weekStart': weekStart,
      'weeklyRequestUsage.count': { $gt: 0 },
    },
    { $inc: { 'weeklyRequestUsage.count': -1 } }
  );
};

module.exports = {
  DEFAULT_WEEKLY_REQUEST_LIMIT,
  getIndianWeek,
  getRecipientWeeklyUsage,
  initializeWeeklyRequestUsage,
  reserveWeeklyRequest,
  releaseWeeklyRequest,
};
