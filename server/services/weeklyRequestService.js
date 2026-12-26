const { getDb } = require('../config/firebase');
const {
  COLLECTIONS,
  toDate,
  serializeDoc,
  stripSensitiveUserFields,
} = require('../config/firestoreHelpers');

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
  const usageWeekStart = toDate(user?.weeklyRequestUsage?.weekStart);
  const used = usageWeekStart && usageWeekStart.getTime() === weekStart.getTime()
    ? Number(user.weeklyRequestUsage.count || 0)
    : 0;
  const limit = Number.isInteger(user?.weeklyRequestLimit)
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

const countPriorRequestsInWeek = async (FoodRequest, recipientId, weekStart, nextReset) => {
  const reqs = await FoodRequest.findAll([['recipient', '==', recipientId]]);
  return reqs.filter((r) => {
    const rt = toDate(r.requestTime);
    return rt && rt >= weekStart && rt < nextReset;
  }).length;
};

const initializeWeeklyRequestUsage = async (_User, FoodRequest, recipientId, date = new Date()) => {
  const db = getDb();
  const { weekStart, nextReset } = getIndianWeek(date);
  const userRef = db.collection(COLLECTIONS.USERS).doc(recipientId);
  const snap = await userRef.get();
  if (!snap.exists) return;

  const data = snap.data();
  if (data.role !== 'recipient') return;
  const existingStart = toDate(data.weeklyRequestUsage?.weekStart);
  if (existingStart && existingStart.getTime() === weekStart.getTime()) {
    return;
  }

  const priorRequestCount = await countPriorRequestsInWeek(FoodRequest, recipientId, weekStart, nextReset);
  await db.runTransaction(async (tx) => {
    const freshSnap = await tx.get(userRef);
    if (!freshSnap.exists) return;
    const freshData = freshSnap.data();
    const freshStart = toDate(freshData.weeklyRequestUsage?.weekStart);
    if (freshStart && freshStart.getTime() === weekStart.getTime()) return;
    tx.update(userRef, {
      weeklyRequestUsage: {
        weekStart,
        count: priorRequestCount,
      },
      updatedAt: new Date(),
    });
  });
};

const reserveWeeklyRequest = async (_User, FoodRequest, recipientId, date = new Date()) => {
  const db = getDb();
  const { weekStart, nextReset } = getIndianWeek(date);
  await initializeWeeklyRequestUsage(_User, FoodRequest, recipientId, date);

  const userRef = db.collection(COLLECTIONS.USERS).doc(recipientId);

  // Backfill count outside transaction in case week rolled over between calls
  const priorCount = await countPriorRequestsInWeek(FoodRequest, recipientId, weekStart, nextReset);

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists) return null;
    const data = snap.data();
    if (data.role !== 'recipient') return null;

    const existingStart = toDate(data.weeklyRequestUsage?.weekStart);
    const sameWeek = existingStart && existingStart.getTime() === weekStart.getTime();
    const currentCount = sameWeek ? Number(data.weeklyRequestUsage.count || 0) : priorCount;
    const limit = Number.isInteger(data.weeklyRequestLimit)
      ? data.weeklyRequestLimit
      : DEFAULT_WEEKLY_REQUEST_LIMIT;

    if (currentCount >= limit) {
      return null;
    }

    const updatedUsage = {
      weekStart,
      count: currentCount + 1,
    };

    tx.update(userRef, {
      weeklyRequestUsage: updatedUsage,
      updatedAt: new Date(),
    });

    const user = stripSensitiveUserFields({
      ...serializeDoc(snap),
      weeklyRequestUsage: updatedUsage,
    });

    return { weekStart, user };
  });
};

const releaseWeeklyRequest = async (_User, recipientId, weekStart) => {
  const db = getDb();
  const userRef = db.collection(COLLECTIONS.USERS).doc(recipientId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists) return;
    const data = snap.data();
    if (data.role !== 'recipient') return;
    const existingStart = toDate(data.weeklyRequestUsage?.weekStart);
    const currentCount = Number(data.weeklyRequestUsage?.count || 0);
    if (existingStart && existingStart.getTime() === toDate(weekStart)?.getTime() && currentCount > 0) {
      tx.update(userRef, {
        weeklyRequestUsage: {
          weekStart: existingStart,
          count: currentCount - 1,
        },
        updatedAt: new Date(),
      });
    }
  });
};

module.exports = {
  DEFAULT_WEEKLY_REQUEST_LIMIT,
  getIndianWeek,
  getRecipientWeeklyUsage,
  initializeWeeklyRequestUsage,
  reserveWeeklyRequest,
  releaseWeeklyRequest,
};
