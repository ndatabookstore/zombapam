const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const maintenanceController = require('../controllers/maintenanceController');
const { protect, restrictTo, checkOwnership } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { uploadFields } = require('../services/fileUploadService');
const MaintenanceLog = require('../models/MaintenanceLog');

// Validation rules
const logIdValidation = [
  param('id').isUUID().withMessage('Invalid log ID')
];

const createLogValidation = [
  body('equipmentId').isUUID().withMessage('Valid equipment ID is required'),
  body('maintenanceType').isIn(['preventive', 'corrective', 'emergency', 'calibration', 'inspection']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('issue').notEmpty().withMessage('Issue description is required'),
  body('technicianId').optional().isUUID(),
  body('status').optional().isIn(['pending', 'in-progress', 'completed', 'cancelled'])
];

const updateLogValidation = [
  ...logIdValidation,
  body('maintenanceType').optional().isIn(['preventive', 'corrective', 'emergency', 'calibration', 'inspection']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
  body('status').optional().isIn(['pending', 'in-progress', 'completed', 'cancelled']),
  body('result').optional().isIn(['successful', 'partial', 'unsuccessful', 'deferred'])
];

const queryValidation = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('search').optional().isString(),
  query('equipmentId').optional().isUUID(),
  query('technicianId').optional().isUUID(),
  query('status').optional().isIn(['pending', 'in-progress', 'completed', 'cancelled']),
  query('maintenanceType').optional().isIn(['preventive', 'corrective', 'emergency', 'calibration', 'inspection']),
  query('fromDate').optional().isISO8601(),
  query('toDate').optional().isISO8601()
];

const signatureValidation = [
  ...logIdValidation,
  body('type').isIn(['technician', 'supervisor']).withMessage('Invalid signature type'),
  body('signature').notEmpty().withMessage('Signature is required')
];

// Routes
router.get('/stats', protect, maintenanceController.getMaintenanceStats);
router.get('/', protect, queryValidation, validate, maintenanceController.getAllLogs);
router.get('/:id', protect, logIdValidation, validate, maintenanceController.getLogById);

// Protected routes
router.post('/',
  protect,
  uploadFields,
  createLogValidation,
  validate,
  maintenanceController.createLog
);

router.put('/:id',
  protect,
  checkOwnership(MaintenanceLog),
  uploadFields,
  updateLogValidation,
  validate,
  maintenanceController.updateLog
);

router.delete('/:id',
  protect,
  restrictTo('head', 'senior'),
  logIdValidation,
  validate,
  maintenanceController.deleteLog
);

router.post('/:id/signature',
  protect,
  signatureValidation,
  validate,
  maintenanceController.addSignature
);

module.exports = router;