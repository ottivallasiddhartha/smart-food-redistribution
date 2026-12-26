const express = require('express');
const router = express.Router();
const { getMyRewards, getRewardHistory } = require('../controllers/rewardController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', getMyRewards);
router.get('/history', getRewardHistory);

module.exports = router;
