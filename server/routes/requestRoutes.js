const express = require('express');
const router = express.Router();
const {
  createRequest,
  getRequests,
  getMyWeeklyRequestHistory,
  getRequestById,
  approveRequest,
  rejectRequest,
  cancelRequest,
} = require('../controllers/requestController');
const { protect, authorizeRoles } = require('../middleware/auth');
const { foodRequestValidation } = require('../middleware/validation');

router.use(protect);

router
  .route('/')
  .post(authorizeRoles('recipient', 'admin'), foodRequestValidation, createRequest)
  .get(getRequests);

router.get('/weekly-usage', authorizeRoles('recipient'), getMyWeeklyRequestHistory);
router.route('/:id').get(getRequestById);

router.put('/:id/approve', authorizeRoles('donor', 'admin'), approveRequest);
router.put('/:id/reject', authorizeRoles('donor', 'admin'), rejectRequest);
router.put('/:id/cancel', authorizeRoles('recipient', 'admin'), cancelRequest);

module.exports = router;
