const mongoose = require('mongoose');

const rewardRuleSchema = new mongoose.Schema(
  {
    ruleKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Rule name is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    points: {
      type: Number,
      required: [true, 'Points value is required'],
      min: [1, 'Points must be at least 1'],
    },
    targetRole: {
      type: String,
      enum: ['donor', 'recipient', 'volunteer', 'all'],
      default: 'all',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isSystemDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('RewardRule', rewardRuleSchema);
