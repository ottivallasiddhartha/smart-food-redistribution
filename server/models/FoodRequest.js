const mongoose = require('mongoose');

const foodRequestSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodListing',
      required: true,
      index: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requestedQuantity: {
      type: Number,
      required: [true, 'Requested quantity is required'],
      min: [1, 'Requested quantity must be at least 1'],
    },
    message: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'COLLECTED', 'COMPLETED', 'CANCELLED'],
      default: 'PENDING',
      index: true,
    },
    requestTime: {
      type: Date,
      default: Date.now,
    },
    approvalTime: {
      type: Date,
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    rejectionTime: {
      type: Date,
    },
    collectionTime: {
      type: Date,
    },
    completionTime: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to help prevent accidental duplicate pending requests from same recipient for same listing
foodRequestSchema.index({ listing: 1, recipient: 1, status: 1 });

module.exports = mongoose.model('FoodRequest', foodRequestSchema);
