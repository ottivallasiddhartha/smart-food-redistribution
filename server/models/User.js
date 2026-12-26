const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false, // Don't return password by default in queries
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    role: {
      type: String,
      enum: ['donor', 'recipient', 'volunteer', 'admin'],
      default: 'donor',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },
    organizationName: {
      type: String,
      trim: true,
      default: '',
    },
    organizationType: {
      type: String,
      enum: ['NGO', 'Shelter', 'Community Kitchen', 'Food Bank', 'Restaurant', 'Caterer', 'Supermarket', 'Individual', 'Other'],
      default: 'Individual',
    },
    address: {
      street: { type: String, default: '' },
      city: { type: String, default: 'Metropolis' },
      state: { type: String, default: 'State' },
      zip: { type: String, default: '' },
      coordinates: {
        lat: { type: Number, default: 28.6139 },
        lng: { type: Number, default: 77.2090 },
      },
    },
    rewardPoints: {
      type: Number,
      default: 0,
      min: 0,
    },
    weeklyRequestLimit: {
      type: Number,
      default: 3,
      min: 0,
      max: 1000,
    },
    weeklyRequestUsage: {
      weekStart: { type: Date },
      count: { type: Number, default: 0, min: 0 },
    },
    preferences: {
      preferredCategories: [{ type: String }],
      maxDistanceKm: { type: Number, default: 20 },
    },
    isVerified: {
      type: Boolean,
      default: true,
    },
    governmentId: {
      type: {
        type: String,
        enum: ['Aadhaar Card', 'PAN Card', 'Voter ID', 'Driving Licence', 'Passport'],
      },
      status: {
        type: String,
        enum: ['Pending', 'Approved', 'Rejected'],
        default: 'Pending',
      },
      rejectionReason: { type: String, default: '' },
      submittedAt: { type: Date },
      reviewedAt: { type: Date },
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      mimeType: { type: String },
      fileSize: { type: Number },
      documentData: { type: Buffer, select: false },
    },
  },
  {
    timestamps: true,
  }
);

// Password hash middleware
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password helper method
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Compound index for role and status
userSchema.index({ role: 1, status: 1 });

module.exports = mongoose.model('User', userSchema);
