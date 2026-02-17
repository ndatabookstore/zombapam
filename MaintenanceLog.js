const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MaintenanceLog = sequelize.define('MaintenanceLog', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  logId: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  workOrderNumber: {
    type: DataTypes.STRING,
    unique: true
  },
  equipmentId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Equipment',
      key: 'id'
    }
  },
  maintenanceType: {
    type: DataTypes.ENUM('preventive', 'corrective', 'emergency', 'calibration', 'inspection'),
    allowNull: false
  },
  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'critical'),
    defaultValue: 'medium'
  },
  date: {
    type: DataTypes.DATE,
    allowNull: false
  },
  timeStart: {
    type: DataTypes.DATE
  },
  timeEnd: {
    type: DataTypes.DATE
  },
  technicianId: {
    type: DataTypes.UUID,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  technicianName: {
    type: DataTypes.STRING
  },
  issue: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  action: {
    type: DataTypes.TEXT
  },
  partsUsed: {
    type: DataTypes.JSONB,
    defaultValue: []
  },
  laborHours: {
    type: DataTypes.DECIMAL(5, 2)
  },
  cost: {
    type: DataTypes.DECIMAL(10, 2)
  },
  status: {
    type: DataTypes.ENUM('pending', 'in-progress', 'completed', 'cancelled'),
    defaultValue: 'pending'
  },
  result: {
    type: DataTypes.ENUM('successful', 'partial', 'unsuccessful', 'deferred')
  },
  recommendations: {
    type: DataTypes.TEXT
  },
  nextMaintenanceDate: {
    type: DataTypes.DATE
  },
  attachments: {
    type: DataTypes.JSONB,
    defaultValue: []
  },
  beforePhotos: {
    type: DataTypes.JSONB,
    defaultValue: []
  },
  afterPhotos: {
    type: DataTypes.JSONB,
    defaultValue: []
  },
  signatures: {
    type: DataTypes.JSONB,
    defaultValue: {
      technician: null,
      supervisor: null
    }
  },
  notes: {
    type: DataTypes.TEXT
  },
  createdBy: {
    type: DataTypes.UUID,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  updatedBy: {
    type: DataTypes.UUID,
    references: {
      model: 'Users',
      key: 'id'
    }
  }
}, {
  timestamps: true,
  indexes: [
    {
      fields: ['logId']
    },
    {
      fields: ['workOrderNumber']
    },
    {
      fields: ['equipmentId']
    },
    {
      fields: ['technicianId']
    },
    {
      fields: ['status']
    },
    {
      fields: ['date']
    }
  ]
});

// Generate work order number before create
MaintenanceLog.beforeCreate(async (log) => {
  if (!log.workOrderNumber) {
    const year = new Date().getFullYear();
    const count = await MaintenanceLog.count({
      where: {
        createdAt: {
          [sequelize.Op.gte]: new Date(year, 0, 1)
        }
      }
    });
    log.workOrderNumber = `WO-${year}-${(count + 1).toString().padStart(4, '0')}`;
  }
  
  if (!log.logId) {
    log.logId = `LOG-${Date.now()}`;
  }
});

module.exports = MaintenanceLog;