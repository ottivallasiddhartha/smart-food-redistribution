const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const {
  createFoodListing,
  getFoodListings,
  getFoodListingById,
  updateFoodListing,
  cancelFoodListing,
} = require('../controllers/foodController');
const { protect, authorizeRoles } = require('../middleware/auth');
const { foodListingValidation } = require('../middleware/validation');

// Optional authentication middleware for public endpoints to personalize scores
const optionalAuth = async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'dev_jwt_secret_smart_food_redistribution_key_2026'
      );
      req.user = await User.findById(decoded.id).select('-password');
    } catch (e) {
      // Ignore token failure for public route
    }
  }
  next();
};

router
  .route('/')
  .get(optionalAuth, getFoodListings)
  .post(protect, authorizeRoles('donor', 'admin'), foodListingValidation, createFoodListing);

router
  .route('/:id')
  .get(optionalAuth, getFoodListingById)
  .put(protect, authorizeRoles('donor', 'admin'), updateFoodListing)
  .delete(protect, authorizeRoles('donor', 'admin'), cancelFoodListing);

module.exports = router;
