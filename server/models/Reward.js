const mongoose = require('mongoose');

const rewardSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    points: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    ruleKey: {
      type: String,
      default: '',
    },
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Redistribution',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'VERIFIED', 'AWARDED', 'REVERSED'],
      default: 'AWARDED',
      index: true,
    },
    verifiedAt: {
      type: Date,
      default: Date.now,
    },
    reversalReason: {
      type: String,
      default: '',
    },
    reversedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reversedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate rewards for the same user, transaction and ruleKey when transaction is provided
rewardSchema.index(
  { user: 1, transaction: 1, ruleKey: 1 },
  {
    unique: true,
    partialFilterExpression: { transaction: { $type: 'objectId' } },
  }
);

module.exports = mongoose.model('Reward', rewardSchema);
