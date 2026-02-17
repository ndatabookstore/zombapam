const { Op } = require('sequelize');
const MaintenanceLog = require('../models/MaintenanceLog');
const Equipment = require('../models/Equipment');
const User = require('../models/User');
const Notification = require('../models/Notification');
const logger = require('../utils/logger');
const { uploadFile } = require('../services/fileUploadService');
const { sendWorkOrderNotification } = require('../services/notificationService');

// Get all maintenance logs with pagination and filters
const getAllLogs = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      equipmentId,
      technicianId,
      status,
      maintenanceType,
      fromDate,
      toDate,
      sortBy = 'date',
      sortOrder = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    
    // Build where clause
    const where = {};
    
    if (search) {
      where[Op.or] = [
        { issue: { [Op.iLike]: `%${search}%` } },
        { action: { [Op.iLike]: `%${search}%` } },
        { workOrderNumber: { [Op.iLike]: `%${search}%` } }
      ];
    }
    
    if (equipmentId) where.equipmentId = equipmentId;
    if (technicianId) where.technicianId = technicianId;
    if (status) where.status = status;
    if (maintenanceType) where.maintenanceType = maintenanceType;
    
    if (fromDate || toDate) {
      where.date = {};
      if (fromDate) where.date[Op.gte] = new Date(fromDate);
      if (toDate) where.date[Op.lte] = new Date(toDate);
    }
    
    // Get logs
    const { count, rows } = await MaintenanceLog.findAndCountAll({
      where,
      order: [[sortBy, sortOrder]],
      limit: parseInt(limit),
      offset: parseInt(offset),
      include: [
        {
          model: Equipment,
          as: 'equipment',
          attributes: ['id', 'name', 'model', 'department']
        },
        {
          model: User,
          as: 'technician',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });
    
    res.json({
      status: 'success',
      data: {
        logs: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          pages: Math.ceil(count / limit),
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    logger.error('Get all maintenance logs error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch maintenance logs'
    });
  }
};

// Get single maintenance log by ID
const getLogById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const log = await MaintenanceLog.findByPk(id, {
      include: [
        {
          model: Equipment,
          as: 'equipment'
        },
        {
          model: User,
          as: 'technician',
          attributes: ['id', 'firstName', 'lastName', 'email', 'signature']
        },
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'firstName', 'lastName']
        },
        {
          model: User,
          as: 'updater',
          attributes: ['id', 'firstName', 'lastName']
        }
      ]
    });
    
    if (!log) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance log not found'
      });
    }
    
    res.json({
      status: 'success',
      data: log
    });
  } catch (error) {
    logger.error('Get maintenance log by ID error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch maintenance log'
    });
  }
};

// Create new maintenance log
const createLog = async (req, res) => {
  try {
    const logData = req.body;
    
    // Verify equipment exists
    const equipment = await Equipment.findByPk(logData.equipmentId);
    if (!equipment) {
      return res.status(400).json({
        status: 'error',
        message: 'Equipment not found'
      });
    }
    
    // Handle file uploads
    if (req.files) {
      if (req.files.attachments) {
        const attachments = [];
        for (const file of req.files.attachments) {
          const result = await uploadFile(file, 'maintenance-attachments');
          attachments.push(result);
        }
        logData.attachments = attachments;
      }
      
      if (req.files.beforePhotos) {
        const photos = [];
        for (const file of req.files.beforePhotos) {
          const result = await uploadFile(file, 'maintenance-photos');
          photos.push(result);
        }
        logData.beforePhotos = photos;
      }
      
      if (req.files.afterPhotos) {
        const photos = [];
        for (const file of req.files.afterPhotos) {
          const result = await uploadFile(file, 'maintenance-photos');
          photos.push(result);
        }
        logData.afterPhotos = photos;
      }
    }
    
    logData.createdBy = req.user.id;
    
    // If technician is assigned, set technician name
    if (logData.technicianId) {
      const technician = await User.findByPk(logData.technicianId);
      if (technician) {
        logData.technicianName = `${technician.firstName} ${technician.lastName}`;
      }
    }
    
    const log = await MaintenanceLog.create(logData);
    
    // Update equipment status if needed
    if (logData.status === 'in-progress') {
      await equipment.update({ status: 'maintenance' });
    }
    
    // Create notification for assigned technician
    if (logData.technicianId) {
      await Notification.create({
        userId: logData.technicianId,
        type: 'work_order_assigned',
        title: 'New Work Order Assigned',
        message: `You have been assigned a new work order: ${log.workOrderNumber}`,
        data: { logId: log.id },
        priority: 'high'
      });
      
      // Send email
      await sendWorkOrderNotification(log, 'assigned');
    }
    
    logger.info(`Maintenance log created: ${log.id} by user ${req.user.id}`);
    
    res.status(201).json({
      status: 'success',
      message: 'Maintenance log created successfully',
      data: log
    });
  } catch (error) {
    logger.error('Create maintenance log error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create maintenance log'
    });
  }
};

// Update maintenance log
const updateLog = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const log = await MaintenanceLog.findByPk(id, {
      include: [{ model: Equipment, as: 'equipment' }]
    });
    
    if (!log) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance log not found'
      });
    }
    
    updates.updatedBy = req.user.id;
    
    // Handle file uploads for updates
    if (req.files) {
      if (req.files.attachments) {
        const attachments = [...(log.attachments || [])];
        for (const file of req.files.attachments) {
          const result = await uploadFile(file, 'maintenance-attachments');
          attachments.push(result);
        }
        updates.attachments = attachments;
      }
      
      if (req.files.beforePhotos) {
        const photos = [...(log.beforePhotos || [])];
        for (const file of req.files.beforePhotos) {
          const result = await uploadFile(file, 'maintenance-photos');
          photos.push(result);
        }
        updates.beforePhotos = photos;
      }
      
      if (req.files.afterPhotos) {
        const photos = [...(log.afterPhotos || [])];
        for (const file of req.files.afterPhotos) {
          const result = await uploadFile(file, 'maintenance-photos');
          photos.push(result);
        }
        updates.afterPhotos = photos;
      }
    }
    
    // If technician changed
    if (updates.technicianId && updates.technicianId !== log.technicianId) {
      const technician = await User.findByPk(updates.technicianId);
      if (technician) {
        updates.technicianName = `${technician.firstName} ${technician.lastName}`;
        
        // Notify new technician
        await Notification.create({
          userId: updates.technicianId,
          type: 'work_order_assigned',
          title: 'Work Order Reassigned',
          message: `Work order ${log.workOrderNumber} has been reassigned to you`,
          data: { logId: log.id },
          priority: 'high'
        });
      }
    }
    
    // If status changed to completed
    if (updates.status === 'completed' && log.status !== 'completed') {
      updates.timeEnd = new Date();
      
      // Update equipment last maintenance date
      if (log.equipment) {
        await log.equipment.update({
          lastMaintenanceDate: log.date,
          nextMaintenanceDate: updates.nextMaintenanceDate || log.nextMaintenanceDate,
          status: 'operational'
        });
      }
      
      // Notify creator that work order is completed
      await Notification.create({
        userId: log.createdBy,
        type: 'work_order_completed',
        title: 'Work Order Completed',
        message: `Work order ${log.workOrderNumber} has been completed by ${updates.technicianName || log.technicianName}`,
        data: { logId: log.id },
        priority: 'medium'
      });
    }
    
    await log.update(updates);
    
    logger.info(`Maintenance log updated: ${id} by user ${req.user.id}`);
    
    res.json({
      status: 'success',
      message: 'Maintenance log updated successfully',
      data: log
    });
  } catch (error) {
    logger.error('Update maintenance log error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update maintenance log'
    });
  }
};

// Delete maintenance log
const deleteLog = async (req, res) => {
  try {
    const { id } = req.params;
    
    const log = await MaintenanceLog.findByPk(id);
    
    if (!log) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance log not found'
      });
    }
    
    // Only allow deletion of pending logs
    if (log.status !== 'pending') {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot delete a work order that is in progress or completed'
      });
    }
    
    await log.destroy();
    
    logger.info(`Maintenance log deleted: ${id} by user ${req.user.id}`);
    
    res.json({
      status: 'success',
      message: 'Maintenance log deleted successfully'
    });
  } catch (error) {
    logger.error('Delete maintenance log error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete maintenance log'
    });
  }
};

// Add signature to maintenance log
const addSignature = async (req, res) => {
  try {
    const { id } = req.params;
    const { type, signature } = req.body; // type: 'technician' or 'supervisor'
    
    const log = await MaintenanceLog.findByPk(id);
    
    if (!log) {
      return res.status(404).json({
        status: 'error',
        message: 'Maintenance log not found'
      });
    }
    
    const signatures = log.signatures || {};
    signatures[type] = {
      userId: req.user.id,
      name: `${req.user.firstName} ${req.user.lastName}`,
      signature,
      timestamp: new Date()
    };
    
    await log.update({ signatures });
    
    res.json({
      status: 'success',
      message: 'Signature added successfully',
      data: { signatures }
    });
  } catch (error) {
    logger.error('Add signature error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to add signature'
    });
  }
};

// Get maintenance statistics
const getMaintenanceStats = async (req, res) => {
  try {
    const { fromDate, toDate } = req.query;
    
    const dateFilter = {};
    if (fromDate || toDate) {
      dateFilter.date = {};
      if (fromDate) dateFilter.date[Op.gte] = new Date(fromDate);
      if (toDate) dateFilter.date[Op.lte] = new Date(toDate);
    }
    
    const total = await MaintenanceLog.count({ where: dateFilter });
    
    const byStatus = await MaintenanceLog.findAll({
      where: dateFilter,
      attributes: [
        'status',
        [sequelize.fn('COUNT', sequelize.col('status')), 'count']
      ],
      group: ['status']
    });
    
    const byType = await MaintenanceLog.findAll({
      where: dateFilter,
      attributes: [
        'maintenanceType',
        [sequelize.fn('COUNT', sequelize.col('maintenanceType')), 'count']
      ],
      group: ['maintenanceType']
    });
    
    const byTechnician = await MaintenanceLog.findAll({
      where: dateFilter,
      attributes: [
        'technicianName',
        [sequelize.fn('COUNT', sequelize.col('technicianName')), 'count']
      ],
      group: ['technicianName'],
      limit: 10
    });
    
    // Average time to complete
    const completedLogs = await MaintenanceLog.findAll({
      where: {
        ...dateFilter,
        status: 'completed',
        timeStart: { [Op.ne]: null },
        timeEnd: { [Op.ne]: null }
      }
    });
    
    let avgCompletionTime = 0;
    if (completedLogs.length > 0) {
      const totalTime = completedLogs.reduce((sum, log) => {
        const start = new Date(log.timeStart);
        const end = new Date(log.timeEnd);
        return sum + (end - start);
      }, 0);
      avgCompletionTime = totalTime / completedLogs.length / (1000 * 60 * 60); // in hours
    }
    
    res.json({
      status: 'success',
      data: {
        total,
        byStatus: byStatus.reduce((acc, curr) => {
          acc[curr.status] = parseInt(curr.dataValues.count);
          return acc;
        }, {}),
        byType: byType.reduce((acc, curr) => {
          acc[curr.maintenanceType] = parseInt(curr.dataValues.count);
          return acc;
        }, {}),
        topTechnicians: byTechnician.map(t => ({
          name: t.technicianName,
          count: parseInt(t.dataValues.count)
        })),
        avgCompletionTime: Math.round(avgCompletionTime * 10) / 10
      }
    });
  } catch (error) {
    logger.error('Get maintenance stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch maintenance statistics'
    });
  }
};

module.exports = {
  getAllLogs,
  getLogById,
  createLog,
  updateLog,
  deleteLog,
  addSignature,
  getMaintenanceStats
};