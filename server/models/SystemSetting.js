const mongoose = require('mongoose');

const systemSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'global_config',
    },
    platformName: {
      type: String,
      default: 'Smart Food Redistribution & Reward System',
    },
    matchingWeights: {
      availability: { type: Number, default: 30 }, // 30%
      location: { type: Number, default: 25 },     // 25%
      quantity: { type: Number, default: 20 },     // 20%
      category: { type: Number, default: 15 },     // 15%
      timing: { type: Number, default: 10 },       // 10%
    },
    allowPublicRegistration: {
      type: Boolean,
      default: true,
    },
    autoApproveVerifiedDonors: {
      type: Boolean,
      default: false,
    },
    supportEmail: {
      type: String,
      default: 'support@smartfood.org',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('SystemSetting', systemSettingSchema);
