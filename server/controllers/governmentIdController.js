const User = require('../models/User');
const { sortDocs } = require('../config/firestoreHelpers');
const { logAdminAction } = require('../services/auditService');
const {
  GOVERNMENT_ID_TYPES,
  hasValidImageSignature,
  saveGovernmentIdDocument,
  readGovernmentIdDocument,
} = require('../services/governmentIdService');

const saveGovernmentId = async (req, res, next) => {
  try {
    if (req.user.role !== 'donor') {
      return res.status(403).json({
        success: false,
        message: 'Government ID verification is for food donors only.',
      });
    }

    const { governmentIdType } = req.body;
    if (!GOVERNMENT_ID_TYPES.includes(governmentIdType)) {
      return res.status(400).json({
        success: false,
        message: 'Select a supported government ID type.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'A government ID image is required.',
      });
    }

    if (!hasValidImageSignature(req.file.buffer, req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: 'The uploaded file is not a valid JPEG, PNG, or WebP image.',
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    if (user.governmentId?.status === 'Approved') {
      return res.status(409).json({
        success: false,
        message: 'Your government ID verification is already approved.',
      });
    }

    await saveGovernmentIdDocument(user._id, req.file.buffer);

    const submittedAt = new Date();
    const governmentId = {
      type: governmentIdType,
      status: 'Pending',
      rejectionReason: '',
      submittedAt,
      reviewedAt: null,
      reviewedBy: null,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      hasDocument: true,
    };

    await User.updateById(user._id, { governmentId });

    res.status(201).json({
      success: true,
      message: 'Government ID submitted for review.',
      governmentId: {
        type: governmentId.type,
        status: governmentId.status,
        submittedAt: governmentId.submittedAt,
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

    const donors = await User.findAll([['role', '==', 'donor']]);
    const filtered = donors.filter(
      (user) => user.governmentId?.hasDocument && user.governmentId?.status === status
    );
    const sorted = sortDocs(filtered, 'governmentId.submittedAt', 'asc');

    res.json({
      success: true,
      verifications: sorted.map((user) => ({
        id: user._id,
        name: user.name,
        email: user.email,
        organizationName: user.organizationName,
        governmentId: {
          type: user.governmentId.type,
          status: user.governmentId.status,
          rejectionReason: user.governmentId.rejectionReason || '',
          submittedAt: user.governmentId.submittedAt || null,
          reviewedAt: user.governmentId.reviewedAt || null,
          mimeType: user.governmentId.mimeType || null,
          fileSize: user.governmentId.fileSize || null,
        },
      })),
    });
  } catch (error) {
    next(error);
  }
};

const getDonorVerificationDocument = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'donor' || !user.governmentId?.hasDocument) {
      return res.status(404).json({ success: false, message: 'Government ID document not found.' });
    }

    const buffer = await readGovernmentIdDocument(user._id);
    if (!buffer) {
      return res.status(404).json({ success: false, message: 'Government ID document not found.' });
    }

    res.set({
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline; filename="government-id"',
    });
    res.type(user.governmentId.mimeType || 'image/png').send(buffer);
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
    if (
      status === 'Rejected' &&
      (!rejectionReason || rejectionReason.trim().length < 5 || rejectionReason.trim().length > 500)
    ) {
      return res.status(400).json({
        success: false,
        message: 'A rejection reason between 5 and 500 characters is required.',
      });
    }

    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'donor' || !user.governmentId?.hasDocument) {
      return res.status(404).json({
        success: false,
        message: 'Donor verification document not found.',
      });
    }

    const reviewedAt = new Date();
    const updatedGovernmentId = {
      ...user.governmentId,
      status,
      rejectionReason: status === 'Rejected' ? rejectionReason.trim() : '',
      reviewedAt,
      reviewedBy: req.user.id,
    };

    await User.updateById(user._id, { governmentId: updatedGovernmentId });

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
        type: updatedGovernmentId.type,
        status: updatedGovernmentId.status,
        rejectionReason: updatedGovernmentId.rejectionReason,
        reviewedAt: updatedGovernmentId.reviewedAt,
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
