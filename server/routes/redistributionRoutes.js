const express = require('express');
const router = express.Router();
const {
  getRedistributions,
  getRedistributionById,
  acceptTask,
  confirmCollection,
  confirmHandover,
} = require('../controllers/redistributionController');
const { protect, authorizeRoles } = require('../middleware/auth');

router.use(protect);

router.route('/').get(getRedistributions);
router.route('/:id').get(getRedistributionById);

router.put('/:id/accept-task', authorizeRoles('volunteer', 'admin'), acceptTask);
router.put('/:id/collect', authorizeRoles('recipient', 'volunteer', 'admin'), confirmCollection);
router.put('/:id/complete', authorizeRoles('donor', 'admin'), confirmHandover);

module.exports = router;
