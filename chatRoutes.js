const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const chatController = require('../controllers/chatController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { uploadArray } = require('../services/fileUploadService');
const { chatLimiter } = require('../middleware/rateLimiter');

// Validation rules
const roomIdValidation = [
  param('roomId').isUUID().withMessage('Invalid room ID')
];

const messageIdValidation = [
  param('messageId').isUUID().withMessage('Invalid message ID')
];

const createDirectRoomValidation = [
  body('userId').isUUID().withMessage('Valid user ID is required')
];

const createGroupValidation = [
  body('name').notEmpty().withMessage('Group name is required'),
  body('memberIds').isArray().withMessage('Member IDs must be an array'),
  body('memberIds.*').isUUID().withMessage('Each member ID must be valid')
];

const sendMessageValidation = [
  param('roomId').isUUID(),
  body('message').optional().isString(),
  body('messageType').optional().isIn(['text', 'image', 'file', 'system']),
  body('replyToId').optional().isUUID()
];

const editMessageValidation = [
  ...messageIdValidation,
  body('message').notEmpty().withMessage('Message content is required')
];

const addReactionValidation = [
  ...messageIdValidation,
  body('reaction').isString().isLength({ max: 10 }).withMessage('Valid reaction is required')
];

const markAsReadValidation = [
  param('roomId').isUUID(),
  body('messageIds').isArray().withMessage('Message IDs must be an array')
];

const addMembersValidation = [
  ...roomIdValidation,
  body('userIds').isArray().withMessage('User IDs must be an array'),
  body('userIds.*').isUUID().withMessage('Each user ID must be valid')
];

// Routes
router.get('/rooms', protect, chatController.getUserRooms);
router.post('/rooms/direct', protect, createDirectRoomValidation, validate, chatController.getOrCreateDirectRoom);
router.post('/rooms/group', protect, createGroupValidation, validate, chatController.createGroupRoom);
router.get('/rooms/:roomId/messages', protect, roomIdValidation, validate, chatController.getRoomMessages);
router.post('/rooms/:roomId/messages', protect, chatLimiter, uploadArray, sendMessageValidation, validate, chatController.sendMessage);
router.put('/rooms/:roomId/messages/:messageId', protect, editMessageValidation, validate, chatController.editMessage);
router.delete('/rooms/:roomId/messages/:messageId', protect, messageIdValidation, validate, chatController.deleteMessage);
router.post('/rooms/:roomId/messages/:messageId/reactions', protect, addReactionValidation, validate, chatController.addReaction);
router.post('/rooms/:roomId/read', protect, markAsReadValidation, validate, chatController.markAsRead);
router.put('/rooms/:roomId/settings', protect, roomIdValidation, validate, chatController.updateRoomSettings);
router.post('/rooms/:roomId/members', protect, addMembersValidation, validate, chatController.addMembers);
router.delete('/rooms/:roomId/members/:userId', protect, roomIdValidation, validate, chatController.removeMember);
router.post('/rooms/:roomId/leave', protect, roomIdValidation, validate, chatController.leaveRoom);

module.exports = router;