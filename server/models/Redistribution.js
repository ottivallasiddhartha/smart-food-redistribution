const mongoose = require('mongoose');

const redistributionSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodListing',
      required: true,
      index: true,
    },
    request: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodRequest',
      required: true,
      unique: true, // One redistribution per approved request
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    volunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      default: null,
    },
    quantity: {
      type: Number,
      required: true,
    },
    unit: {
      type: String,
      default: 'Meals',
    },
    pickupLocation: {
      address: { type: String, required: true },
      city: { type: String, default: 'Metropolis' },
      state: { type: String, default: 'State' },
      zip: { type: String, default: '' },
      instructions: { type: String, default: '' },
    },
    scheduledTime: {
      type: Date,
      default: Date.now,
    },
    handoverTime: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['SCHEDULED', 'PICKUP_PENDING', 'COLLECTED', 'COMPLETED', 'CANCELLED'],
      default: 'SCHEDULED',
      index: true,
    },
    donorConfirmed: {
      type: Boolean,
      default: false,
    },
    recipientConfirmed: {
      type: Boolean,
      default: false,
    },
    volunteerConfirmed: {
      type: Boolean,
      default: false,
    },
    verificationNotes: {
      type: String,
      default: '',
    },
    verificationCode: {
      type: String,
      default: () => Math.floor(100000 + Math.random() * 900000).toString(),
    },
    cancellationReason: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

redistributionSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Redistribution', redistributionSchema);
