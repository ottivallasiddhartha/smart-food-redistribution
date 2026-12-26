const jwt = require('jsonwebtoken');
const User = require('../models/User');
const {
  GOVERNMENT_ID_TYPES,
  hasValidImageSignature,
  saveGovernmentIdDocument,
} = require('../services/governmentIdService');

const publicUser = (user) => ({
  id: user._id || user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  status: user.status,
  organizationName: user.organizationName,
  organizationType: user.organizationType,
  rewardPoints: user.rewardPoints,
  address: user.address,
  preferences: user.preferences,
  governmentId:
    user.role === 'donor'
      ? {
          type: user.governmentId?.type || '',
          status: user.governmentId?.status || 'Pending',
          rejectionReason: user.governmentId?.rejectionReason || '',
          submittedAt: user.governmentId?.submittedAt || null,
          reviewedAt: user.governmentId?.reviewedAt || null,
        }
      : undefined,
});

const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'dev_jwt_secret_smart_food_redistribution_key_2026',
    { expiresIn: '30d' }
  );
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      role = 'donor',
      organizationName,
      organizationType,
      address,
    } = req.body;

    if (req.file && role !== 'donor') {
      return res.status(400).json({
        success: false,
        message: 'Government ID documents can only be submitted by food donors.',
      });
    }

    if (req.file && !GOVERNMENT_ID_TYPES.includes(req.body.governmentIdType)) {
      return res.status(400).json({
        success: false,
        message: 'Select a supported government ID type.',
      });
    }

    if (req.file && !hasValidImageSignature(req.file.buffer, req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: 'The uploaded file is not a valid JPEG, PNG, or WebP image.',
      });
    }

    let parsedAddress = address || {};
    if (typeof parsedAddress === 'string') {
      try {
        parsedAddress = JSON.parse(parsedAddress);
      } catch (error) {
        return res.status(400).json({ success: false, message: 'Address must be valid JSON.' });
      }
    }

    const userExists = await User.findByEmail(email.toLowerCase());
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email address already exists.',
      });
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      phone,
      role,
      organizationName: organizationName || '',
      organizationType: organizationType || 'Individual',
      address: parsedAddress,
      ...(req.file && {
        governmentId: {
          type: req.body.governmentIdType,
          status: 'Pending',
          rejectionReason: '',
          submittedAt: new Date(),
          mimeType: req.file.mimetype,
          fileSize: req.file.size,
          hasDocument: true,
        },
      }),
    });

    if (req.file) {
      try {
        await saveGovernmentIdDocument(user._id, req.file.buffer);
      } catch (uploadErr) {
        // Roll back user creation if document chunk write fails
        await User.deleteById(user._id).catch(() => {});
        throw uploadErr;
      }
    }

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Registration successful!',
      token,
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findByEmail(email.toLowerCase(), { includePassword: true });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password credentials.',
      });
    }

    const isMatch = await User.matchPassword(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password credentials.',
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'Your account is currently suspended. Please contact the platform administrator.',
      });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({
      success: true,
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Public / Private
const logoutUser = async (req, res) => {
  res.json({ success: true, message: 'Successfully logged out.' });
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  logoutUser,
};
