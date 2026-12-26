const mongoose = require('mongoose');

const adminLogSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'USER_SUSPENDED',
        'USER_ACTIVATED',
        'ROLE_CHANGED',
        'LISTING_MODERATED',
        'LISTING_CANCELLED',
        'REWARD_AWARDED',
        'REWARD_REVERSED',
        'REWARD_RULE_CREATED',
        'REWARD_RULE_UPDATED',
        'REWARD_RULE_DELETED',
        'REQUEST_OVERRIDE',
        'TRANSACTION_UPDATED',
        'SETTINGS_UPDATED',
        'DONOR_ID_APPROVED',
        'DONOR_ID_REJECTED',
        'WEEKLY_REQUEST_LIMIT_UPDATED',
      ],
      index: true,
    },
    targetType: {
      type: String,
      required: true,
      enum: ['User', 'FoodListing', 'FoodRequest', 'Redistribution', 'Reward', 'RewardRule', 'SystemSetting'],
    },
    targetId: {
      type: String,
      default: '',
    },
    description: {
      type: String,
      required: true,
    },
    ipAddress: {
      type: String,
      default: '127.0.0.1',
    },
  },
  {
    timestamps: true,
  }
);

adminLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AdminLog', adminLogSchema);
