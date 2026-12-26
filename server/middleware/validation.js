const { body, validationResult } = require('express-validator');
const { isValidId } = require('../config/firestoreHelpers');

// Result validation handler middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const extractedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return res.status(400).json({
      success: false,
      message: extractedErrors[0].message || 'Validation error',
      errors: extractedErrors,
    });
  }
  next();
};

const registerValidation = [
  body('name').trim().notEmpty().withMessage('Full name is required'),
  body('email').trim().isEmail().withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('phone').trim().notEmpty().withMessage('Phone number is required'),
  body('role')
    .optional()
    .isIn(['donor', 'recipient', 'volunteer', 'admin'])
    .withMessage('Invalid role specified'),
  validate,
];

const loginValidation = [
  body('email').trim().isEmail().withMessage('Please provide a valid email address'),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
];

const foodListingValidation = [
  body('foodName').trim().notEmpty().withMessage('Food name is required'),
  body('category')
    .isIn([
      'Cooked Meals',
      'Rice',
      'Vegetables',
      'Fruits',
      'Bakery',
      'Packaged Food',
      'Groceries',
      'Other',
    ])
    .withMessage('Please select a valid food category'),
  body('quantity')
    .isFloat({ min: 1 })
    .withMessage('Quantity must be a positive number (minimum 1)'),
  body('unit')
    .isIn(['Meals', 'kg', 'Portions', 'Boxes', 'Packets', 'Liters'])
    .withMessage('Please select an explicitly supported unit'),
  body('availableUntil')
    .notEmpty()
    .withMessage('Availability end date/time is required'),
  body('safetyAcknowledged')
    .custom((val) => val === true || val === 'true')
    .withMessage('Food safety confirmation is mandatory before publishing food'),
  validate,
];

const foodRequestValidation = [
  body('listingId')
    .trim()
    .custom((val) => isValidId(val))
    .withMessage('Valid listing ID is required'),
  body('requestedQuantity')
    .isFloat({ min: 1 })
    .withMessage('Requested quantity must be at least 1'),
  validate,
];

const rewardRuleValidation = [
  body('ruleKey').trim().notEmpty().withMessage('Rule key is required (e.g. COMPLETED_DONATION)'),
  body('name').trim().notEmpty().withMessage('Rule name is required'),
  body('points').isInt({ min: 1 }).withMessage('Points must be a positive integer'),
  validate,
];

module.exports = {
  validate,
  registerValidation,
  loginValidation,
  foodListingValidation,
  foodRequestValidation,
  rewardRuleValidation,
};
