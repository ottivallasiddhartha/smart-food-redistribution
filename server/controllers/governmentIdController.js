const User = require('../models/User');
const { logAdminAction } = require('../services/auditService');
const {
  GOVERNMENT_ID_TYPES,
  hasValidImageSignature,
} = require('../services/governmentIdService');

const saveGovernmentId = async (req, res, next) => {
  try {
    if (req.user.role !== 'donor') {
      return res.status(403).json({ success: false, message: 'Government ID verification is for food donors only.' });
    }

    const { governmentIdType } = req.body;
    if (!GOVERNMENT_ID_TYPES.includes(governmentIdType)) {
      return res.status(400).json({ success: false, message: 'Select a supported government ID type.' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'A government ID image is required.' });
    }

    if (!hasValidImageSignature(req.file.buffer, req.file.mimetype)) {
      return res.status(400).json({ success: false, message: 'The uploaded file is not a valid JPEG, PNG, or WebP image.' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    if (user.governmentId?.status === 'Approved') {
      return res.status(409).json({ success: false, message: 'Your government ID verification is already approved.' });
    }

    user.governmentId = {
      type: governmentIdType,
      status: 'Pending',
      rejectionReason: '',
      submittedAt: new Date(),
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      documentData: req.file.buffer,
    };
    await user.save();

    res.status(201).json({
      success: true,
      message: 'Government ID submitted for review.',
      governmentId: {
        type: user.governmentId.type,
        status: user.governmentId.status,
        submittedAt: user.governmentId.submittedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getDonorVerifications = async (req, res, next) => {
  try {
    const status = req.query.status || 'Pending';
    if (!['Pending', 'Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid verification status.' });
    }

    const users = await User.find({
      role: 'donor',
      'governmentId.status': status,
      'governmentId.documentData': { $exists: true },
    })
      .select('name email organizationName governmentId.type governmentId.status governmentId.rejectionReason governmentId.submittedAt governmentId.reviewedAt governmentId.mimeType governmentId.fileSize')
      .sort({ 'governmentId.submittedAt': 1 })
      .lean();

    res.json({
      success: true,
      verifications: users.map((user) => ({
        id: user._id,
        name: user.name,
        email: user.email,
        organizationName: user.organizationName,
        governmentId: user.governmentId,
      })),
    });
  } catch (error) {
    next(error);
  }
};

const getDonorVerificationDocument = async (req, res, next) => {
  try {
    const user = await User.findOne({
      _id: req.params.id,
      role: 'donor',
      'governmentId.documentData': { $exists: true },
    }).select('+governmentId.documentData');

    if (!user?.governmentId?.documentData) {
      return res.status(404).json({ success: false, message: 'Government ID document not found.' });
    }

    res.set({
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline; filename="government-id"',
    });
    res.type(user.governmentId.mimeType).send(user.governmentId.documentData);
  } catch (error) {
    next(error);
  }
};

const reviewDonorVerification = async (req, res, next) => {
  try {
    const { status, rejectionReason } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Choose Approved or Rejected.' });
    }
    if (status === 'Rejected' && (!rejectionReason || rejectionReason.trim().length < 5 || rejectionReason.trim().length > 500)) {
      return res.status(400).json({ success: false, message: 'A rejection reason between 5 and 500 characters is required.' });
    }

    const user = await User.findOne({
      _id: req.params.id,
      role: 'donor',
      'governmentId.documentData': { $exists: true },
    });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Donor verification document not found.' });
    }

    user.governmentId.status = status;
    user.governmentId.rejectionReason = status === 'Rejected' ? rejectionReason.trim() : '';
    user.governmentId.reviewedAt = new Date();
    user.governmentId.reviewedBy = req.user.id;
    await user.save();

    await logAdminAction({
      adminId: req.user.id,
      action: status === 'Approved' ? 'DONOR_ID_APPROVED' : 'DONOR_ID_REJECTED',
      targetType: 'User',
      targetId: user._id,
      description: `Government ID verification ${status.toLowerCase()} for donor ${user.email}.`,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: `Donor verification ${status.toLowerCase()}.`,
      governmentId: {
        type: user.governmentId.type,
        status: user.governmentId.status,
        rejectionReason: user.governmentId.rejectionReason,
        reviewedAt: user.governmentId.reviewedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  saveGovernmentId,
  getDonorVerifications,
  getDonorVerificationDocument,
  reviewDonorVerification,
};
