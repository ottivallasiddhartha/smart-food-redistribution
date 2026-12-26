const express = require('express');
const router = express.Router();
const {
  getAdminDashboard,
  getAdminAnalytics,
  getUsers,
  updateUserStatus,
  updateUserRole,
  getAllListings,
  moderateListing,
  getAllRequests,
  getAllRedistributions,
  getRewardRules,
  createRewardRule,
  updateRewardRule,
  deleteRewardRule,
  getAllRewards,
  reverseRewardTransaction,
  getAuditLogs,
  getSettings,
  updateSettings,
} = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/auth');
const { rewardRuleValidation } = require('../middleware/validation');
const {
  getDonorVerifications,
  getDonorVerificationDocument,
  reviewDonorVerification,
} = require('../controllers/governmentIdController');
const {
  getWeeklyRequestManagement,
  updateRecipientWeeklyRequestLimit,
} = require('../controllers/weeklyRequestController');

// Require admin authentication for all routes
router.use(protect, authorizeRoles('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/analytics', getAdminAnalytics);
router.get('/weekly-requests', getWeeklyRequestManagement);
router.put('/weekly-requests/:id/limit', updateRecipientWeeklyRequestLimit);
router.get('/donor-verifications', getDonorVerifications);
router.get('/donor-verifications/:id/document', getDonorVerificationDocument);
router.put('/donor-verifications/:id', reviewDonorVerification);

router.get('/users', getUsers);
router.put('/users/:id/status', updateUserStatus);
router.put('/users/:id/role', updateUserRole);

router.get('/listings', getAllListings);
router.put('/listings/:id/moderate', moderateListing);

router.get('/requests', getAllRequests);
router.get('/redistributions', getAllRedistributions);

router.get('/rewards', getAllRewards);
router.put('/rewards/:id/reverse', reverseRewardTransaction);

router
  .route('/reward-rules')
  .get(getRewardRules)
  .post(rewardRuleValidation, createRewardRule);

router
  .route('/reward-rules/:id')
  .put(updateRewardRule)
  .delete(deleteRewardRule);

router.get('/audit-logs', getAuditLogs);

router
  .route('/settings')
  .get(getSettings)
  .put(updateSettings);

module.exports = router;
