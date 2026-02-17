const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const userController = require('../controllers/userController');
const { protect, restrictTo } = require('../middleware/auth');
const { validate } = require('../middleware/validation');

// Validation rules
const userIdValidation = [
  param('id').isUUID().withMessage('Invalid user ID')
];

const updateUserValidation = [
  ...userIdValidation,
  body('firstName').optional(),
  body('lastName').optional(),
  body('phone').optional(),
  body('extension').optional(),
  body('emergencyContact').optional(),
  body('notificationPreferences').optional().isObject()
];

const notificationValidation = [
  param('notificationId').isUUID().withMessage('Invalid notification ID')
];

// Routes
router.get('/profile', protect, userController.getProfile);
router.put('/profile', protect, userController.updateProfile);
router.get('/notifications', protect, userController.getNotifications);
router.put('/notifications/:notificationId/read', protect, notificationValidation, validate, userController.markNotificationRead);
router.put('/notifications/read-all', protect, userController.markAllNotificationsRead);

// Admin only routes
router.get('/', protect, restrictTo('head'), userController.getAllUsers);
router.get('/:id', protect, restrictTo('head'), userIdValidation, validate, userController.getUserById);
router.put('/:id', protect, restrictTo('head'), updateUserValidation, validate, userController.updateUser);
router.delete('/:id', protect, restrictTo('head'), userIdValidation, validate, userController.deleteUser);
router.post('/:id/deactivate', protect, restrictTo('head'), userIdValidation, validate, userController.deactivateUser);
router.post('/:id/activate', protect, restrictTo('head'), userIdValidation, validate, userController.activateUser);

module.exports = router;