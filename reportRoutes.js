const express = require('express');
const router = express.Router();
const { body, query } = require('express-validator');
const reportController = require('../controllers/reportController');
const { protect, restrictTo } = require('../middleware/auth');
const { validate } = require('../middleware/validation');

// Validation rules
const dateRangeValidation = [
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('format').optional().isIn(['pdf', 'excel', 'csv', 'json'])
];

const equipmentReportValidation = [
  ...dateRangeValidation,
  query('department').optional().isString(),
  query('status').optional().isIn(['operational', 'maintenance', 'out-of-service', 'retired'])
];

const maintenanceReportValidation = [
  ...dateRangeValidation,
  query('technicianId').optional().isUUID(),
  query('equipmentId').optional().isUUID(),
  query('maintenanceType').optional().isIn(['preventive', 'corrective', 'emergency', 'calibration', 'inspection'])
];

// Routes
router.get('/equipment', protect, restrictTo('head', 'senior'), equipmentReportValidation, validate, reportController.generateEquipmentReport);
router.get('/maintenance', protect, restrictTo('head', 'senior'), maintenanceReportValidation, validate, reportController.generateMaintenanceReport);
router.get('/cost', protect, restrictTo('head'), dateRangeValidation, validate, reportController.generateCostReport);
router.get('/performance', protect, restrictTo('head', 'senior'), dateRangeValidation, validate, reportController.generatePerformanceReport);
router.get('/inventory', protect, restrictTo('head'), reportController.generateInventoryReport);
router.post('/schedule', protect, restrictTo('head'), reportController.scheduleReport);
router.get('/scheduled', protect, restrictTo('head'), reportController.getScheduledReports);
router.delete('/scheduled/:id', protect, restrictTo('head'), reportController.deleteScheduledReport);

module.exports = router;