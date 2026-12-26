const { getDb } = require('../config/firebase');
const {
  COLLECTIONS,
  serializeDoc,
  populateField,
  sortDocs,
  createAppError,
} = require('../config/firestoreHelpers');
const Redistribution = require('../models/Redistribution');
const FoodListing = require('../models/FoodListing');
const FoodRequest = require('../models/FoodRequest');
const { awardPoints } = require('../services/rewardService');
const { createNotification } = require('../services/notificationService');

// @desc    Get redistributions
// @route   GET /api/redistributions
// @access  Private
const getRedistributions = async (req, res, next) => {
  try {
    const { status, availableForVolunteer } = req.query;
    const whereClauses = [];

    if (req.user.role === 'donor') {
      whereClauses.push(['donor', '==', req.user.id]);
    } else if (req.user.role === 'recipient') {
      whereClauses.push(['recipient', '==', req.user.id]);
    } else if (req.user.role === 'volunteer') {
      if (availableForVolunteer === 'true') {
        whereClauses.push(['status', '==', 'SCHEDULED']);
      } else {
        whereClauses.push(['volunteer', '==', req.user.id]);
      }
    } else if (status && status !== 'ALL') {
      whereClauses.push(['status', '==', status]);
    }

    let redistributions = await Redistribution.findAll(whereClauses);

    if (req.user.role === 'volunteer' && availableForVolunteer === 'true') {
      redistributions = redistributions.filter((r) => !r.volunteer);
    }

    if (status && status !== 'ALL') {
      redistributions = redistributions.filter((r) => r.status === status);
    }

    redistributions = sortDocs(redistributions, 'createdAt', 'desc');
    redistributions = await populateField(redistributions, 'listing', COLLECTIONS.FOOD_LISTINGS, [
      'foodName',
      'category',
      'image',
      'pickupLocation',
      'unit',
      'quantity',
    ]);
    redistributions = await populateField(redistributions, 'donor', COLLECTIONS.USERS, [
      'name',
      'organizationName',
      'phone',
      'email',
      'address',
    ]);
    redistributions = await populateField(redistributions, 'recipient', COLLECTIONS.USERS, [
      'name',
      'organizationName',
      'phone',
      'email',
      'address',
    ]);
    redistributions = await populateField(redistributions, 'volunteer', COLLECTIONS.USERS, [
      'name',
      'phone',
      'email',
    ]);

    res.json({
      success: true,
      count: redistributions.length,
      redistributions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single redistribution by ID
// @route   GET /api/redistributions/:id
// @access  Private
const getRedistributionById = async (req, res, next) => {
  try {
    let redistribution = await Redistribution.findById(req.params.id);

    if (!redistribution) {
      return res.status(404).json({ success: false, message: 'Redistribution transaction not found.' });
    }

    redistribution = await populateField(redistribution, 'listing', COLLECTIONS.FOOD_LISTINGS);
    redistribution = await populateField(redistribution, 'donor', COLLECTIONS.USERS, [
      'name',
      'organizationName',
      'phone',
      'email',
      'address',
    ]);
    redistribution = await populateField(redistribution, 'recipient', COLLECTIONS.USERS, [
      'name',
      'organizationName',
      'phone',
      'email',
      'address',
    ]);
    redistribution = await populateField(redistribution, 'volunteer', COLLECTIONS.USERS, [
      'name',
      'phone',
      'email',
    ]);

    const donorId = redistribution.donor?._id || redistribution.donor;
    const recipientId = redistribution.recipient?._id || redistribution.recipient;
    const isAuthorized =
      req.user.role === 'admin' ||
      req.user.role === 'volunteer' ||
      req.user.id === donorId ||
      req.user.id === recipientId;

    if (!isAuthorized) {
      return res.status(403).json({ success: false, message: 'Unauthorized to view this transaction.' });
    }

    res.json({
      success: true,
      redistribution,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Volunteer accepts collection task
// @route   PUT /api/redistributions/:id/accept-task
// @access  Private (Volunteer, Admin)
const acceptTask = async (req, res, next) => {
  try {
    const db = getDb();
    const ref = db.collection(COLLECTIONS.REDISTRIBUTIONS).doc(req.params.id);

    const redistribution = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) {
        throw createAppError('Redistribution not found.', 404);
      }
      const current = serializeDoc(snap);
      if (current.volunteer) {
        throw createAppError('This task has already been claimed by another volunteer.', 400);
      }
      const updates = {
        volunteer: req.user.id,
        status: 'PICKUP_PENDING',
        updatedAt: new Date(),
      };
      tx.update(ref, updates);
      return { ...current, ...updates };
    });

    await createNotification({
      userId: redistribution.donor,
      title: 'Volunteer Assigned',
      type: 'PICKUP_REMINDER',
      message: `Volunteer ${req.user.name} has been assigned to coordinate pickup for your listing.`,
      data: { transactionId: redistribution._id },
    });

    res.json({
      success: true,
      message: 'You have accepted this redistribution task.',
      redistribution,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Recipient or Volunteer confirms collection
// @route   PUT /api/redistributions/:id/collect
// @access  Private (Recipient, Volunteer, Admin)
const confirmCollection = async (req, res, next) => {
  try {
    const { notes } = req.body;
    const redistribution = await Redistribution.findById(req.params.id);

    if (!redistribution) {
      return res.status(404).json({ success: false, message: 'Redistribution transaction not found.' });
    }

    const isRecipient = req.user.id === redistribution.recipient;
    const isVolunteer = redistribution.volunteer && req.user.id === redistribution.volunteer;
    const isAdmin = req.user.role === 'admin';

    if (!isRecipient && !isVolunteer && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Only the recipient, assigned volunteer, or admin can confirm collection.',
      });
    }

    if (redistribution.status === 'COMPLETED') {
      return res.status(400).json({ success: false, message: 'This transaction is already completed.' });
    }

    const updates = { status: 'COLLECTED' };
    if (isRecipient || isAdmin) updates.recipientConfirmed = true;
    if (isVolunteer) updates.volunteerConfirmed = true;
    if (notes) updates.verificationNotes = notes;

    const updated = await Redistribution.updateById(redistribution._id, updates);

    await FoodRequest.updateById(redistribution.request, {
      status: 'COLLECTED',
      collectionTime: new Date(),
    });

    await createNotification({
      userId: redistribution.donor,
      title: '📦 Food Collected by Recipient',
      type: 'PICKUP_REMINDER',
      message: `The recipient has confirmed pickup of ${redistribution.quantity} ${redistribution.unit}. Please confirm handover to complete the transaction.`,
      data: { transactionId: redistribution._id },
    });

    res.json({
      success: true,
      message: 'Food collection confirmed successfully.',
      redistribution: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Donor or Admin confirms handover -> triggers completion & automated rewards
// @route   PUT /api/redistributions/:id/complete
// @access  Private (Donor, Admin)
const confirmHandover = async (req, res, next) => {
  try {
    const { notes } = req.body;
    const db = getDb();
    const ref = db.collection(COLLECTIONS.REDISTRIBUTIONS).doc(req.params.id);

    const redistribution = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) {
        throw createAppError('Redistribution transaction not found.', 404);
      }
      const current = serializeDoc(snap);

      const isDonor = req.user.id === current.donor;
      const isAdmin = req.user.role === 'admin';
      if (!isDonor && !isAdmin) {
        throw createAppError('Only the donor or admin can confirm handover completion.', 403);
      }

      if (current.status === 'COMPLETED') {
        throw createAppError('This redistribution transaction has already been completed.', 400);
      }

      const now = new Date();
      const updates = {
        donorConfirmed: true,
        status: 'COMPLETED',
        handoverTime: now,
        updatedAt: now,
      };
      if (notes) updates.verificationNotes = notes;
      tx.update(ref, updates);

      return { ...current, ...updates };
    });

    const listing = await FoodListing.findById(redistribution.listing);

    await FoodRequest.updateById(redistribution.request, {
      status: 'COMPLETED',
      completionTime: new Date(),
    });

    if (listing && listing.remainingQuantity <= 0) {
      await FoodListing.updateById(listing._id, { status: 'COMPLETED' });
    }

    const rewardResults = [];

    try {
      const donorReward = await awardPoints({
        userId: redistribution.donor,
        ruleKey: 'COMPLETED_DONATION',
        reason: `Completed surplus food donation (${redistribution.quantity} ${redistribution.unit} of ${listing?.foodName || 'Food'})`,
        transactionId: redistribution._id,
        fallbackPoints: 10,
      });
      rewardResults.push({ role: 'donor', result: donorReward });
    } catch (rErr) {
      console.error('Error awarding donor points:', rErr.message);
    }

    try {
      const recipientReward = await awardPoints({
        userId: redistribution.recipient,
        ruleKey: 'SUCCESSFUL_REDISTRIBUTION',
        reason: `Verified food receipt and rescue (${redistribution.quantity} ${redistribution.unit})`,
        transactionId: redistribution._id,
        fallbackPoints: 10,
      });
      rewardResults.push({ role: 'recipient', result: recipientReward });
    } catch (rErr) {
      console.error('Error awarding recipient points:', rErr.message);
    }

    if (redistribution.volunteer) {
      try {
        const volunteerReward = await awardPoints({
          userId: redistribution.volunteer,
          ruleKey: 'VOLUNTEER_SUPPORT',
          reason: 'Assisted surplus food handover coordination',
          transactionId: redistribution._id,
          fallbackPoints: 5,
        });
        rewardResults.push({ role: 'volunteer', result: volunteerReward });
      } catch (vErr) {
        console.error('Error awarding volunteer points:', vErr.message);
      }
    }

    await createNotification({
      userId: redistribution.recipient,
      title: '🎉 Redistribution Completed!',
      type: 'HANDOVER_COMPLETED',
      message: `The handover for ${listing?.foodName || 'food'} is officially completed. Impact points have been awarded!`,
      data: { transactionId: redistribution._id },
    });

    res.json({
      success: true,
      message: 'Redistribution successfully completed and reward points awarded!',
      redistribution,
      rewardResults,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRedistributions,
  getRedistributionById,
  acceptTask,
  confirmCollection,
  confirmHandover,
};
