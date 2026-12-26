const mongoose = require('mongoose');

const foodListingSchema = new mongoose.Schema(
  {
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    foodName: {
      type: String,
      required: [true, 'Food name is required'],
      trim: true,
      maxlength: 120,
    },
    category: {
      type: String,
      required: [true, 'Food category is required'],
      enum: [
        'Cooked Meals',
        'Rice',
        'Vegetables',
        'Fruits',
        'Bakery',
        'Packaged Food',
        'Groceries',
        'Other',
      ],
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    remainingQuantity: {
      type: Number,
      min: 0,
    },
    unit: {
      type: String,
      required: [true, 'Measurement unit is required'],
      enum: ['Meals', 'kg', 'Portions', 'Boxes', 'Packets', 'Liters'],
    },
    preparationDateTime: {
      type: Date,
      default: Date.now,
    },
    availableFrom: {
      type: Date,
      required: [true, 'Available from date/time is required'],
      default: Date.now,
    },
    availableUntil: {
      type: Date,
      required: [true, 'Available until date/time is required'],
      index: true,
    },
    pickupLocation: {
      address: { type: String, required: true },
      city: { type: String, default: 'Metropolis' },
      state: { type: String, default: 'State' },
      zip: { type: String, default: '' },
      instructions: { type: String, default: '' },
      coordinates: {
        lat: { type: Number, default: 28.6139 },
        lng: { type: Number, default: 77.2090 },
      },
    },
    foodCondition: {
      type: String,
      enum: [
        'Freshly Prepared',
        'Good Condition',
        'Sealed / Packaged',
        'Perishable - Use Soon',
      ],
      default: 'Freshly Prepared',
    },
    image: {
      type: String,
      default: '',
    },
    safetyAcknowledged: {
      type: Boolean,
      required: [true, 'Food safety acknowledgement is required'],
      validate: {
        validator: function (val) {
          return val === true;
        },
        message: 'You must confirm that this food is suitable and safe for redistribution',
      },
    },
    dietaryInfo: {
      isVegetarian: { type: Boolean, default: true },
      isVegan: { type: Boolean, default: false },
      allergens: [{ type: String }],
    },
    status: {
      type: String,
      enum: [
        'DRAFT',
        'AVAILABLE',
        'REQUESTED',
        'APPROVED',
        'RESERVED',
        'COMPLETED',
        'EXPIRED',
        'CANCELLED',
      ],
      default: 'AVAILABLE',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Initialize remainingQuantity to quantity on first save
foodListingSchema.pre('save', function (next) {
  if (this.isNew && this.remainingQuantity === undefined) {
    this.remainingQuantity = this.quantity;
  }
  // Check if past expiry
  if (this.availableUntil && new Date() > this.availableUntil && this.status === 'AVAILABLE') {
    this.status = 'EXPIRED';
  }
  next();
});

foodListingSchema.index({ foodName: 'text', description: 'text' });
foodListingSchema.index({ status: 1, availableUntil: 1 });
foodListingSchema.index({ category: 1, status: 1 });

module.exports = mongoose.model('FoodListing', foodListingSchema);
