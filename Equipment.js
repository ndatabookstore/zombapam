const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Equipment = sequelize.define('Equipment', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  equipmentId: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  model: {
    type: DataTypes.STRING,
    allowNull: false
  },
  serialNumber: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  manufacturer: {
    type: DataTypes.STRING
  },
  department: {
    type: DataTypes.STRING,
    allowNull: false
  },
  location: {
    type: DataTypes.STRING
  },
  status: {
    type: DataTypes.ENUM('operational', 'maintenance', 'out-of-service', 'retired'),
    defaultValue: 'operational'
  },
  condition: {
    type: DataTypes.ENUM('excellent', 'good', 'fair', 'poor'),
    defaultValue: 'good'
  },
  purchaseDate: {
    type: DataTypes.DATE
  },
  purchaseCost: {
    type: DataTypes.DECIMAL(10, 2)
  },
  warrantyExpiry: {
    type: DataTypes.DATE
  },
  warrantyProvider: {
    type: DataTypes.STRING
  },
  lastMaintenanceDate: {
    type: DataTypes.DATE
  },
  nextMaintenanceDate: {
    type: DataTypes.DATE
  },
  maintenanceInterval: {
    type: DataTypes.INTEGER, // in days
    comment: 'Preventive maintenance interval in days'
  },
  maintenanceIntervalType: {
    type: DataTypes.ENUM('daily', 'weekly', 'monthly', 'quarterly', 'yearly'),
    defaultValue: 'monthly'
  },
  criticality: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'critical'),
    defaultValue: 'medium'
  },
  manuals: {
    type: DataTypes.JSONB,
    defaultValue: []
  },
  photos: {
    type: DataTypes.JSONB,
    defaultValue: []
  },
  notes: {
    type: DataTypes.TEXT
  },
  specifications: {
    type: DataTypes.JSONB,
    defaultValue: {}
  },
  metadata: {
    type: DataTypes.JSONB,
    defaultValue: {}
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
      fields: ['equipmentId']
    },
    {
      fields: ['serialNumber']
    },
    {
      fields: ['department']
    },
    {
      fields: ['status']
    },
    {
      fields: ['nextMaintenanceDate']
    }
  ]
});

// Virtual field for maintenance status
Equipment.prototype.getMaintenanceStatus = function() {
  if (!this.nextMaintenanceDate) return 'unknown';
  
  const today = new Date();
  const nextDate = new Date(this.nextMaintenanceDate);
  const daysUntil = Math.ceil((nextDate - today) / (1000 * 60 * 60 * 24));
  
  if (daysUntil < 0) return 'overdue';
  if (daysUntil <= 7) return 'due-soon';
  if (daysUntil <= 30) return 'upcoming';
  return 'scheduled';
};

module.exports = Equipment;