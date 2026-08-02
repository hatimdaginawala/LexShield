// backend/routes/userRoutes.js
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { validate, validators } = require('../middleware/validation');
const { authMiddleware } = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

// Get current user profile
router.get('/me', userController.getProfile);

// Update user profile
router.put('/me', userController.updateProfile);

// Change password
router.put('/me/password', userController.changePassword);

// Delete account
router.delete('/me', userController.deleteAccount);

// Get user preferences
router.get('/me/preferences', userController.getPreferences);

// Update user preferences
router.put('/me/preferences', userController.updatePreferences);

module.exports = router;