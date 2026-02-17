const { Op } = require('sequelize');
const Equipment = require('../models/Equipment');
const MaintenanceLog = require('../models/MaintenanceLog');
const Notification = require('../models/Notification');
const logger = require('../utils/logger');
const { uploadFile, deleteFile } = require('../services/fileUploadService');
const { sendMaintenanceNotification } = require('../services/notificationService');

// Get all equipment with pagination and filters
const getAllEquipment = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      department,
      status,
      criticality,
      sortBy = 'createdAt',
      sortOrder = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    
    // Build where clause
    const where = {};
    
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { model: { [Op.iLike]: `%${search}%` } },
        { serialNumber: { [Op.iLike]: `%${search}%` } },
        { equipmentId: { [Op.iLike]: `%${search}%` } }
      ];
    }
    
    if (department) where.department = department;
    if (status) where.status = status;
    if (criticality) where.criticality = criticality;
    
    // Get equipment
    const { count, rows } = await Equipment.findAndCountAll({
      where,
      order: [[sortBy, sortOrder]],
      limit: parseInt(limit),
      offset: parseInt(offset),
      include: [
        {
          model: MaintenanceLog,
          as: 'maintenanceLogs',
          limit: 5,
          order: [['date', 'DESC']],
          separate: true
        }
      ]
    });
    
    res.json({
      status: 'success',
      data: {
        equipment: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          pages: Math.ceil(count / limit),
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    logger.error('Get all equipment error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch equipment'
    });
  }
};

// Get single equipment by ID
const getEquipmentById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const equipment = await Equipment.findByPk(id, {
      include: [
        {
          model: MaintenanceLog,
          as: 'maintenanceLogs',
          order: [['date', 'DESC']]
        }
      ]
    });
    
    if (!equipment) {
      return res.status(404).json({
        status: 'error',
        message: 'Equipment not found'
      });
    }
    
    res.json({
      status: 'success',
      data: equipment
    });
  } catch (error) {
    logger.error('Get equipment by ID error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch equipment'
    });
  }
};

// Create new equipment
const createEquipment = async (req, res) => {
  try {
    const equipmentData = req.body;
    
    // Check if serial number already exists
    const existing = await Equipment.findOne({
      where: {
        [Op.or]: [
          { serialNumber: equipmentData.serialNumber },
          { equipmentId: equipmentData.equipmentId }
        ]
      }
    });
    
    if (existing) {
      return res.status(400).json({
        status: 'error',
        message: 'Equipment with this serial number or ID already exists'
      });
    }
    
    // Handle file uploads
    if (req.files) {
      if (req.files.manuals) {
        const manuals = [];
        for (const file of req.files.manuals) {
          const result = await uploadFile(file, 'manuals');
          manuals.push(result);
        }
        equipmentData.manuals = manuals;
      }
      
      if (req.files.photos) {
        const photos = [];
        for (const file of req.files.photos) {
          const result = await uploadFile(file, 'equipment-photos');
          photos.push(result);
        }
        equipmentData.photos = photos;
      }
    }
    
    equipmentData.createdBy = req.user.id;
    
    const equipment = await Equipment.create(equipmentData);
    
    logger.info(`Equipment created: ${equipment.id} by user ${req.user.id}`);
    
    res.status(201).json({
      status: 'success',
      message: 'Equipment created successfully',
      data: equipment
    });
  } catch (error) {
    logger.error('Create equipment error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create equipment'
    });
  }
};

// Update equipment
const updateEquipment = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const equipment = await Equipment.findByPk(id);
    
    if (!equipment) {
      return res.status(404).json({
        status: 'error',
        message: 'Equipment not found'
      });
    }
    
    // Check serial number uniqueness if changed
    if (updates.serialNumber && updates.serialNumber !== equipment.serialNumber) {
      const existing = await Equipment.findOne({
        where: { serialNumber: updates.serialNumber }
      });
      
      if (existing) {
        return res.status(400).json({
          status: 'error',
          message: 'Serial number already exists'
        });
      }
    }
    
    updates.updatedBy = req.user.id;
    
    await equipment.update(updates);
    
    logger.info(`Equipment updated: ${id} by user ${req.user.id}`);
    
    res.json({
      status: 'success',
      message: 'Equipment updated successfully',
      data: equipment
    });
  } catch (error) {
    logger.error('Update equipment error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update equipment'
    });
  }
};

// Delete equipment
const deleteEquipment = async (req, res) => {
  try {
    const { id } = req.params;
    
    const equipment = await Equipment.findByPk(id);
    
    if (!equipment) {
      return res.status(404).json({
        status: 'error',
        message: 'Equipment not found'
      });
    }
    
    // Check if there are associated maintenance logs
    const logCount = await MaintenanceLog.count({
      where: { equipmentId: id }
    });
    
    if (logCount > 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot delete equipment with maintenance history. Consider archiving instead.'
      });
    }
    
    // Delete associated files
    if (equipment.manuals && equipment.manuals.length > 0) {
      for (const manual of equipment.manuals) {
        await deleteFile(manual.key);
      }
    }
    
    if (equipment.photos && equipment.photos.length > 0) {
      for (const photo of equipment.photos) {
        await deleteFile(photo.key);
      }
    }
    
    await equipment.destroy();
    
    logger.info(`Equipment deleted: ${id} by user ${req.user.id}`);
    
    res.json({
      status: 'success',
      message: 'Equipment deleted successfully'
    });
  } catch (error) {
    logger.error('Delete equipment error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete equipment'
    });
  }
};

// Get equipment statistics
const getEquipmentStats = async (req, res) => {
  try {
    const total = await Equipment.count();
    
    const byStatus = await Equipment.findAll({
      attributes: [
        'status',
        [sequelize.fn('COUNT', sequelize.col('status')), 'count']
      ],
      group: ['status']
    });
    
    const byDepartment = await Equipment.findAll({
      attributes: [
        'department',
        [sequelize.fn('COUNT', sequelize.col('department')), 'count']
      ],
      group: ['department']
    });
    
    const byCriticality = await Equipment.findAll({
      attributes: [
        'criticality',
        [sequelize.fn('COUNT', sequelize.col('criticality')), 'count']
      ],
      group: ['criticality']
    });
    
    const upcomingMaintenance = await Equipment.count({
      where: {
        nextMaintenanceDate: {
          [Op.between]: [new Date(), new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)]
        }
      }
    });
    
    const overdueMaintenance = await Equipment.count({
      where: {
        nextMaintenanceDate: {
          [Op.lt]: new Date()
        }
      }
    });
    
    res.json({
      status: 'success',
      data: {
        total,
        byStatus: byStatus.reduce((acc, curr) => {
          acc[curr.status] = parseInt(curr.dataValues.count);
          return acc;
        }, {}),
        byDepartment: byDepartment.reduce((acc, curr) => {
          acc[curr.department] = parseInt(curr.dataValues.count);
          return acc;
        }, {}),
        byCriticality: byCriticality.reduce((acc, curr) => {
          acc[curr.criticality] = parseInt(curr.dataValues.count);
          return acc;
        }, {}),
        upcomingMaintenance,
        overdueMaintenance
      }
    });
  } catch (error) {
    logger.error('Get equipment stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch equipment statistics'
    });
  }
};

// Check maintenance due
const checkMaintenanceDue = async () => {
  try {
    const dueEquipment = await Equipment.findAll({
      where: {
        nextMaintenanceDate: {
          [Op.lte]: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Next 7 days
        },
        status: 'operational'
      }
    });
    
    for (const equipment of dueEquipment) {
      const daysUntil = Math.ceil(
        (new Date(equipment.nextMaintenanceDate) - new Date()) / (1000 * 60 * 60 * 24)
      );
      
      // Create notification
      await Notification.create({
        userId: null, // Broadcast to all technicians
        type: daysUntil < 0 ? 'maintenance_overdue' : 'maintenance_due',
        title: daysUntil < 0 ? 'Maintenance Overdue' : 'Maintenance Due Soon',
        message: `${equipment.name} (${equipment.equipmentId}) maintenance is ${daysUntil < 0 ? 'overdue' : 'due in ' + daysUntil + ' days'}`,
        data: { equipmentId: equipment.id },
        priority: daysUntil < 0 ? 'high' : 'medium',
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      });
      
      // Send email notifications
      await sendMaintenanceNotification(equipment, daysUntil);
    }
  } catch (error) {
    logger.error('Check maintenance due error:', error);
  }
};

// Run maintenance check every day at 8 AM
const scheduleMaintenanceCheck = () => {
  const now = new Date();
  const night = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    8, 0, 0
  );
  const msUntilMorning = night.getTime() - now.getTime();
  
  setTimeout(() => {
    checkMaintenanceDue();
    setInterval(checkMaintenanceDue, 24 * 60 * 60 * 1000); // Run every 24 hours
  }, msUntilMorning);
};

module.exports = {
  getAllEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  getEquipmentStats,
  scheduleMaintenanceCheck
};