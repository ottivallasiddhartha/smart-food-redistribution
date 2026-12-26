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
    const query = {};

    if (status && status !== 'ALL') {
      query.status = status;
    }

    if (req.user.role === 'donor') {
      query.donor = req.user.id;
    } else if (req.user.role === 'recipient') {
      query.recipient = req.user.id;
    } else if (req.user.role === 'volunteer') {
      if (availableForVolunteer === 'true') {
        // Unassigned scheduled tasks
        query.volunteer = null;
        query.status = 'SCHEDULED';
      } else {
        // Assigned to this volunteer
        query.volunteer = req.user.id;
      }
    }
    // Admin sees all

    const redistributions = await Redistribution.find(query)
      .populate('listing', 'foodName category image pickupLocation unit quantity')
      .populate('donor', 'name organizationName phone email address')
      .populate('recipient', 'name organizationName phone email address')
      .populate('volunteer', 'name phone email')
      .sort({ createdAt: -1 });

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
    const redistribution = await Redistribution.findById(req.params.id)
      .populate('listing')
      .populate('donor', 'name organizationName phone email address')
      .populate('recipient', 'name organizationName phone email address')
      .populate('volunteer', 'name phone email');

    if (!redistribution) {
      return res.status(404).json({ success: false, message: 'Redistribution transaction not found.' });
    }

    const isAuthorized =
      req.user.role === 'admin' ||
      req.user.role === 'volunteer' ||
      req.user.id === redistribution.donor._id.toString() ||
      req.user.id === redistribution.recipient._id.toString();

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
    const redistribution = await Redistribution.findById(req.params.id);

    if (!redistribution) {
      return res.status(404).json({ success: false, message: 'Redistribution not found.' });
    }

    if (redistribution.volunteer) {
      return res.status(400).json({ success: false, message: 'This task has already been claimed by another volunteer.' });
    }

    redistribution.volunteer = req.user.id;
    redistribution.status = 'PICKUP_PENDING';
    await redistribution.save();

    // Notify donor and recipient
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
    const { verificationCode, notes } = req.body;
    const redistribution = await Redistribution.findById(req.params.id);

    if (!redistribution) {
      return res.status(404).json({ success: false, message: 'Redistribution transaction not found.' });
    }

    const isRecipient = req.user.id === redistribution.recipient.toString();
    const isVolunteer = redistribution.volunteer && req.user.id === redistribution.volunteer.toString();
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

    if (isRecipient || isAdmin) {
      redistribution.recipientConfirmed = true;
    }
    if (isVolunteer) {
      redistribution.volunteerConfirmed = true;
    }

    redistribution.status = 'COLLECTED';
    if (notes) redistribution.verificationNotes = notes;
    await redistribution.save();

    // Update request state
    await FoodRequest.findByIdAndUpdate(redistribution.request, {
      status: 'COLLECTED',
      collectionTime: new Date(),
    });

    // Notify donor that collection has occurred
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
      redistribution,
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
    const redistribution = await Redistribution.findById(req.params.id)
      .populate('listing')
      .populate('donor', 'name email')
      .populate('recipient', 'name email');

    if (!redistribution) {
      return res.status(404).json({ success: false, message: 'Redistribution transaction not found.' });
    }

    const isDonor = req.user.id === redistribution.donor._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isDonor && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Only the donor or admin can confirm handover completion.',
      });
    }

    if (redistribution.status === 'COMPLETED') {
      return res.status(400).json({
        success: false,
        message: 'This redistribution transaction has already been completed.',
      });
    }

    // Mark completed
    redistribution.donorConfirmed = true;
    redistribution.status = 'COMPLETED';
    redistribution.handoverTime = new Date();
    if (notes) redistribution.verificationNotes = notes;
    await redistribution.save();

    // Update FoodRequest
    await FoodRequest.findByIdAndUpdate(redistribution.request, {
      status: 'COMPLETED',
      completionTime: new Date(),
    });

    // Update FoodListing if remaining quantity is 0
    if (redistribution.listing && redistribution.listing.remainingQuantity <= 0) {
      await FoodListing.findByIdAndUpdate(redistribution.listing._id, {
        status: 'COMPLETED',
      });
    }

    // ============================================
    // AWARD REWARDS VIA REWARD SERVICE
    // ============================================
    const rewardResults = [];

    // 1. Award Donor Points (e.g. 10 pts default or configured in DB)
    try {
      const donorReward = await awardPoints({
        userId: redistribution.donor._id,
        ruleKey: 'COMPLETED_DONATION',
        reason: `Completed surplus food donation (${redistribution.quantity} ${redistribution.unit} of ${redistribution.listing?.foodName || 'Food'})`,
        transactionId: redistribution._id,
        fallbackPoints: 10,
      });
      rewardResults.push({ role: 'donor', result: donorReward });
    } catch (rErr) {
      console.error('Error awarding donor points:', rErr.message);
    }

    // 2. Award Recipient Points (e.g. 10 pts)
    try {
      const recipientReward = await awardPoints({
        userId: redistribution.recipient._id,
        ruleKey: 'SUCCESSFUL_REDISTRIBUTION',
        reason: `Verified food receipt and rescue (${redistribution.quantity} ${redistribution.unit})`,
        transactionId: redistribution._id,
        fallbackPoints: 10,
      });
      rewardResults.push({ role: 'recipient', result: recipientReward });
    } catch (rErr) {
      console.error('Error awarding recipient points:', rErr.message);
    }

    // 3. Award Volunteer Points if assigned (e.g. 5 pts)
    if (redistribution.volunteer) {
      try {
        const volunteerReward = await awardPoints({
          userId: redistribution.volunteer,
          ruleKey: 'VOLUNTEER_SUPPORT',
          reason: `Assisted surplus food handover coordination`,
          transactionId: redistribution._id,
          fallbackPoints: 5,
        });
        rewardResults.push({ role: 'volunteer', result: volunteerReward });
      } catch (vErr) {
        console.error('Error awarding volunteer points:', vErr.message);
      }
    }

    // Notify all parties of completed transaction
    await createNotification({
      userId: redistribution.recipient._id,
      title: '🎉 Redistribution Completed!',
      type: 'HANDOVER_COMPLETED',
      message: `The handover for ${redistribution.listing?.foodName || 'food'} is officially completed. Impact points have been awarded!`,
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
