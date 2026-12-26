const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: [
        'LISTING_MATCH',
        'REQUEST_NEW',
        'REQUEST_APPROVED',
        'REQUEST_REJECTED',
        'PICKUP_REMINDER',
        'HANDOVER_COMPLETED',
        'REWARD_AWARDED',
        'REWARD_REVERSED',
        'EXPIRING_SOON',
        'ADMIN_ANNOUNCEMENT',
      ],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    data: {
      listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodListing' },
      requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodRequest' },
      transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Redistribution' },
      rewardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reward' },
      additionalInfo: { type: mongoose.Schema.Types.Mixed },
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
