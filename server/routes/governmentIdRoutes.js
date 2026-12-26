const express = require('express');
const router = express.Router();
const { saveGovernmentId } = require('../controllers/governmentIdController');
const { protect, authorizeRoles } = require('../middleware/auth');
const governmentIdUpload = require('../middleware/governmentIdUpload');

router.post('/me', protect, authorizeRoles('donor'), governmentIdUpload, saveGovernmentId);

module.exports = router;
