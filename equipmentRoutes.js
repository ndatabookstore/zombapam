const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const equipmentController = require('../controllers/equipmentController');
const { protect, restrictTo, checkOwnership } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { uploadFields } = require('../services/fileUploadService');
const Equipment = require('../models/Equipment');

// Validation rules
const equipmentIdValidation = [
  param('id').isUUID().withMessage('Invalid equipment ID')
];

const createEquipmentValidation = [
  body('equipmentId').notEmpty().withMessage('Equipment ID is required'),
  body('name').notEmpty().withMessage('Equipment name is required'),
  body('model').notEmpty().withMessage('Model is required'),
  body('serialNumber').notEmpty().withMessage('Serial number is required'),
  body('department').notEmpty().withMessage('Department is required'),
  body('status').optional().isIn(['operational', 'maintenance', 'out-of-service', 'retired']),
  body('criticality').optional().isIn(['low', 'medium', 'high', 'critical'])
];

const updateEquipmentValidation = [
  ...equipmentIdValidation,
  body('equipmentId').optional(),
  body('name').optional(),
  body('model').optional(),
  body('serialNumber').optional(),
  body('department').optional(),
  body('status').optional().isIn(['operational', 'maintenance', 'out-of-service', 'retired']),
  body('criticality').optional().isIn(['low', 'medium', 'high', 'critical'])
];

const queryValidation = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('search').optional().isString(),
  query('department').optional().isString(),
  query('status').optional().isIn(['operational', 'maintenance', 'out-of-service', 'retired']),
  query('criticality').optional().isIn(['low', 'medium', 'high', 'critical'])
];

// Routes
router.get('/stats', protect, equipmentController.getEquipmentStats);
router.get('/', protect, queryValidation, validate, equipmentController.getAllEquipment);
router.get('/:id', protect, equipmentIdValidation, validate, equipmentController.getEquipmentById);

// Protected routes with role restrictions
router.post('/',
  protect,
  restrictTo('head', 'senior'),
  uploadFields,
  createEquipmentValidation,
  validate,
  equipmentController.createEquipment
);

router.put('/:id',
  protect,
  restrictTo('head', 'senior'),
  checkOwnership(Equipment),
  uploadFields,
  updateEquipmentValidation,
  validate,
  equipmentController.updateEquipment
);

router.delete('/:id',
  protect,
  restrictTo('head'),
  equipmentIdValidation,
  validate,
  equipmentController.deleteEquipment
);

module.exports = router;