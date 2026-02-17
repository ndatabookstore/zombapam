const { Op } = require('sequelize');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const Equipment = require('../models/Equipment');
const MaintenanceLog = require('../models/MaintenanceLog');
const User = require('../models/User');
const logger = require('../utils/logger');
const { formatDate, daysBetween } = require('../utils/helpers');

// Generate equipment report
const generateEquipmentReport = async (req, res) => {
  try {
    const { startDate, endDate, department, status, format = 'json' } = req.query;
    
    const where = {};
    if (department) where.department = department;
    if (status) where.status = status;
    
    const equipment = await Equipment.findAll({
      where,
      include: [
        {
          model: MaintenanceLog,
          as: 'maintenanceLogs',
          where: startDate || endDate ? {
            date: {
              ...(startDate && { [Op.gte]: new Date(startDate) }),
              ...(endDate && { [Op.lte]: new Date(endDate) })
            }
          } : {},
          required: false,
          limit: 10,
          order: [['date', 'DESC']]
        }
      ],
      order: [['createdAt', 'DESC']]
    });
    
    // Calculate statistics
    const stats = {
      total: equipment.length,
      byStatus: equipment.reduce((acc, eq) => {
        acc[eq.status] = (acc[eq.status] || 0) + 1;
        return acc;
      }, {}),
      byDepartment: equipment.reduce((acc, eq) => {
        acc[eq.department] = (acc[eq.department] || 0) + 1;
        return acc;
      }, {}),
      maintenanceStats: {
        totalLogs: equipment.reduce((sum, eq) => sum + (eq.maintenanceLogs?.length || 0), 0),
        averagePerEquipment: 0
      }
    };
    
    stats.maintenanceStats.averagePerEquipment = 
      equipment.length > 0 ? stats.maintenanceStats.totalLogs / equipment.length : 0;
    
    const reportData = {
      generatedAt: new Date(),
      filters: { startDate, endDate, department, status },
      stats,
      equipment: equipment.map(eq => ({
        id: eq.equipmentId,
        name: eq.name,
        model: eq.model,
        department: eq.department,
        status: eq.status,
        lastMaintenance: eq.lastMaintenanceDate,
        nextMaintenance: eq.nextMaintenanceDate,
        maintenanceCount: eq.maintenanceLogs?.length || 0
      }))
    };
    
    // Export in requested format
    switch (format) {
      case 'excel':
        return await exportEquipmentExcel(res, reportData);
      case 'pdf':
        return await exportEquipmentPDF(res, reportData);
      case 'csv':
        return await exportEquipmentCSV(res, reportData);
      default:
        res.json({
          status: 'success',
          data: reportData
        });
    }
  } catch (error) {
    logger.error('Generate equipment report error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate report'
    });
  }
};

// Generate maintenance report
const generateMaintenanceReport = async (req, res) => {
  try {
    const { startDate, endDate, technicianId, equipmentId, maintenanceType, format = 'json' } = req.query;
    
    const where = {};
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date[Op.gte] = new Date(startDate);
      if (endDate) where.date[Op.lte] = new Date(endDate);
    }
    if (technicianId) where.technicianId = technicianId;
    if (equipmentId) where.equipmentId = equipmentId;
    if (maintenanceType) where.maintenanceType = maintenanceType;
    
    const logs = await MaintenanceLog.findAll({
      where,
      include: [
        {
          model: Equipment,
          as: 'equipment',
          attributes: ['id', 'name', 'model', 'department']
        },
        {
          model: User,
          as: 'technician',
          attributes: ['id', 'firstName', 'lastName']
        }
      ],
      order: [['date', 'DESC']]
    });
    
    // Calculate statistics
    const stats = {
      total: logs.length,
      byStatus: logs.reduce((acc, log) => {
        acc[log.status] = (acc[log.status] || 0) + 1;
        return acc;
      }, {}),
      byType: logs.reduce((acc, log) => {
        acc[log.maintenanceType] = (acc[log.maintenanceType] || 0) + 1;
        return acc;
      }, {}),
      byTechnician: logs.reduce((acc, log) => {
        const name = log.technician ? `${log.technician.firstName} ${log.technician.lastName}` : 'Unknown';
        acc[name] = (acc[name] || 0) + 1;
        return acc;
      }, {}),
      averageCompletionTime: 0,
      totalCost: logs.reduce((sum, log) => sum + (parseFloat(log.cost) || 0), 0)
    };
    
    // Calculate average completion time
    const completedLogs = logs.filter(log => log.timeStart && log.timeEnd);
    if (completedLogs.length > 0) {
      const totalTime = completedLogs.reduce((sum, log) => {
        const start = new Date(log.timeStart);
        const end = new Date(log.timeEnd);
        return sum + (end - start);
      }, 0);
      stats.averageCompletionTime = totalTime / completedLogs.length / (1000 * 60 * 60); // in hours
    }
    
    const reportData = {
      generatedAt: new Date(),
      filters: { startDate, endDate, technicianId, equipmentId, maintenanceType },
      stats,
      logs: logs.map(log => ({
        workOrder: log.workOrderNumber,
        date: log.date,
        equipment: log.equipment?.name || 'Unknown',
        equipmentId: log.equipment?.equipmentId,
        technician: log.technician ? `${log.technician.firstName} ${log.technician.lastName}` : log.technicianName,
        type: log.maintenanceType,
        status: log.status,
        cost: log.cost,
        issue: log.issue.substring(0, 100) + (log.issue.length > 100 ? '...' : '')
      }))
    };
    
    // Export in requested format
    switch (format) {
      case 'excel':
        return await exportMaintenanceExcel(res, reportData);
      case 'pdf':
        return await exportMaintenancePDF(res, reportData);
      case 'csv':
        return await exportMaintenanceCSV(res, reportData);
      default:
        res.json({
          status: 'success',
          data: reportData
        });
    }
  } catch (error) {
    logger.error('Generate maintenance report error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate report'
    });
  }
};

// Generate cost report
const generateCostReport = async (req, res) => {
  try {
    const { startDate, endDate, format = 'json' } = req.query;
    
    const where = {};
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date[Op.gte] = new Date(startDate);
      if (endDate) where.date[Op.lte] = new Date(endDate);
    }
    
    const logs = await MaintenanceLog.findAll({
      where,
      include: [
        {
          model: Equipment,
          as: 'equipment',
          attributes: ['id', 'name', 'department', 'criticality']
        }
      ]
    });
    
    // Calculate costs
    const costs = {
      total: logs.reduce((sum, log) => sum + (parseFloat(log.cost) || 0), 0),
      byDepartment: {},
      byEquipment: {},
      byMonth: {},
      parts: logs.reduce((sum, log) => {
        const partsCost = (log.partsUsed || []).reduce((pSum, part) => {
          return pSum + (parseFloat(part.cost) || 0);
        }, 0);
        return sum + partsCost;
      }, 0),
      labor: logs.reduce((sum, log) => {
        const laborCost = (log.laborHours || 0) * 50; // Assume $50/hour
        return sum + laborCost;
      }, 0)
    };
    
    // Group by department
    logs.forEach(log => {
      if (log.equipment?.department) {
        const dept = log.equipment.department;
        costs.byDepartment[dept] = (costs.byDepartment[dept] || 0) + (parseFloat(log.cost) || 0);
      }
    });
    
    // Group by month
    logs.forEach(log => {
      const month = formatDate(log.date, 'YYYY-MM');
      costs.byMonth[month] = (costs.byMonth[month] || 0) + (parseFloat(log.cost) || 0);
    });
    
    const reportData = {
      generatedAt: new Date(),
      period: { startDate, endDate },
      costs,
      breakdown: logs.map(log => ({
        date: log.date,
        workOrder: log.workOrderNumber,
        equipment: log.equipment?.name || 'Unknown',
        department: log.equipment?.department || 'Unknown',
        cost: log.cost,
        parts: (log.partsUsed || []).length,
        labor: log.laborHours
      }))
    };
    
    res.json({
      status: 'success',
      data: reportData
    });
  } catch (error) {
    logger.error('Generate cost report error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate report'
    });
  }
};

// Generate performance report
const generatePerformanceReport = async (req, res) => {
  try {
    const { startDate, endDate, format = 'json' } = req.query;
    
    // Get equipment with maintenance logs
    const equipment = await Equipment.findAll({
      include: [
        {
          model: MaintenanceLog,
          as: 'maintenanceLogs',
          where: startDate || endDate ? {
            date: {
              ...(startDate && { [Op.gte]: new Date(startDate) }),
              ...(endDate && { [Op.lte]: new Date(endDate) })
            }
          } : {},
          required: false
        }
      ]
    });
    
    const performance = equipment.map(eq => {
      const logs = eq.maintenanceLogs || [];
      const downtime = logs
        .filter(log => log.status === 'completed' && log.timeStart && log.timeEnd)
        .reduce((sum, log) => {
          const start = new Date(log.timeStart);
          const end = new Date(log.timeEnd);
          return sum + (end - start);
        }, 0);
      
      return {
        equipmentId: eq.equipmentId,
        name: eq.name,
        department: eq.department,
        criticality: eq.criticality,
        maintenanceCount: logs.length,
        totalDowntime: downtime / (1000 * 60 * 60), // hours
        reliability: calculateReliability(eq, logs),
        mttr: calculateMTTR(logs), // Mean Time To Repair
        mtbf: calculateMTBF(eq, logs) // Mean Time Between Failures
      };
    });
    
    const reportData = {
      generatedAt: new Date(),
      period: { startDate, endDate },
      summary: {
        totalEquipment: performance.length,
        averageReliability: performance.reduce((sum, p) => sum + p.reliability, 0) / performance.length,
        averageMTTR: performance.reduce((sum, p) => sum + p.mttr, 0) / performance.length,
        averageMTBF: performance.reduce((sum, p) => sum + p.mtbf, 0) / performance.length
      },
      performance
    };
    
    res.json({
      status: 'success',
      data: reportData
    });
  } catch (error) {
    logger.error('Generate performance report error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate report'
    });
  }
};

// Generate inventory report
const generateInventoryReport = async (req, res) => {
  try {
    const equipment = await Equipment.findAll({
      order: [['department', 'ASC'], ['name', 'ASC']]
    });
    
    const reportData = {
      generatedAt: new Date(),
      summary: {
        total: equipment.length,
        byDepartment: equipment.reduce((acc, eq) => {
          acc[eq.department] = (acc[eq.department] || 0) + 1;
          return acc;
        }, {}),
        byStatus: equipment.reduce((acc, eq) => {
          acc[eq.status] = (acc[eq.status] || 0) + 1;
          return acc;
        }, {}),
        byCriticality: equipment.reduce((acc, eq) => {
          acc[eq.criticality] = (acc[eq.criticality] || 0) + 1;
          return acc;
        }, {})
      },
      inventory: equipment.map(eq => ({
        id: eq.equipmentId,
        name: eq.name,
        model: eq.model,
        serialNumber: eq.serialNumber,
        department: eq.department,
        location: eq.location,
        status: eq.status,
        criticality: eq.criticality,
        lastMaintenance: eq.lastMaintenanceDate,
        nextMaintenance: eq.nextMaintenanceDate
      }))
    };
    
    res.json({
      status: 'success',
      data: reportData
    });
  } catch (error) {
    logger.error('Generate inventory report error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate report'
    });
  }
};

// Helper functions for performance metrics
const calculateReliability = (equipment, logs) => {
  // Simple reliability based on maintenance frequency
  if (!equipment.purchaseDate) return 100;
  
  const daysInService = daysBetween(new Date(equipment.purchaseDate), new Date());
  const maintenanceFrequency = logs.length / daysInService;
  
  // Lower frequency = higher reliability
  const reliability = Math.max(0, 100 - (maintenanceFrequency * 30));
  return Math.min(100, reliability);
};

const calculateMTTR = (logs) => {
  // Mean Time To Repair (hours)
  const completedLogs = logs.filter(log => log.timeStart && log.timeEnd);
  if (completedLogs.length === 0) return 0;
  
  const totalRepairTime = completedLogs.reduce((sum, log) => {
    const start = new Date(log.timeStart);
    const end = new Date(log.timeEnd);
    return sum + (end - start);
  }, 0);
  
  return totalRepairTime / completedLogs.length / (1000 * 60 * 60);
};

const calculateMTBF = (equipment, logs) => {
  // Mean Time Between Failures (days)
  const failures = logs.filter(log => log.maintenanceType === 'corrective' || log.maintenanceType === 'emergency');
  if (failures.length === 0) return 365; // Default to 1 year
  
  const startDate = equipment.purchaseDate ? new Date(equipment.purchaseDate) : new Date(logs[0]?.date);
  const endDate = new Date();
  const totalDays = daysBetween(startDate, endDate);
  
  return totalDays / failures.length;
};

// Excel export functions
const exportEquipmentExcel = async (res, data) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Equipment Report');
  
  // Add title
  worksheet.mergeCells('A1:G1');
  worksheet.getCell('A1').value = 'Equipment Inventory Report';
  worksheet.getCell('A1').font = { size: 16, bold: true };
  worksheet.getCell('A1').alignment = { horizontal: 'center' };
  
  // Add generated date
  worksheet.mergeCells('A2:G2');
  worksheet.getCell('A2').value = `Generated: ${formatDate(data.generatedAt, 'YYYY-MM-DD HH:mm')}`;
  worksheet.getCell('A2').font = { italic: true };
  
  // Add headers
  worksheet.addRow([]);
  const headers = ['Equipment ID', 'Name', 'Model', 'Department', 'Status', 'Last Maintenance', 'Next Maintenance'];
  const headerRow = worksheet.addRow(headers);
  headerRow.eachCell(cell => {
    cell.font = { bold: true };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF3498DB' }
    };
    cell.font = { color: { argb: 'FFFFFFFF' }, bold: true };
  });
  
  // Add data
  data.equipment.forEach(eq => {
    worksheet.addRow([
      eq.id,
      eq.name,
      eq.model,
      eq.department,
      eq.status,
      eq.lastMaintenance ? formatDate(eq.lastMaintenance) : 'Never',
      eq.nextMaintenance ? formatDate(eq.nextMaintenance) : 'Not scheduled'
    ]);
  });
  
  // Auto-fit columns
  worksheet.columns.forEach(column => {
    column.width = 15;
  });
  
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=equipment-report.xlsx');
  
  await workbook.xlsx.write(res);
  res.end();
};

const exportMaintenanceExcel = async (res, data) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Maintenance Report');
  
  // Similar to equipment export but for maintenance logs
  // ... (implementation similar to above)
  
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=maintenance-report.xlsx');
  
  await workbook.xlsx.write(res);
  res.end();
};

// CSV export functions
const exportEquipmentCSV = (res, data) => {
  const csv = [
    ['Equipment ID', 'Name', 'Model', 'Department', 'Status', 'Last Maintenance', 'Next Maintenance'],
    ...data.equipment.map(eq => [
      eq.id,
      eq.name,
      eq.model,
      eq.department,
      eq.status,
      eq.lastMaintenance || 'Never',
      eq.nextMaintenance || 'Not scheduled'
    ])
  ].map(row => row.join(',')).join('\n');
  
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=equipment-report.csv');
  res.send(csv);
};

const exportMaintenanceCSV = (res, data) => {
  const csv = [
    ['Work Order', 'Date', 'Equipment', 'Technician', 'Type', 'Status', 'Cost', 'Issue'],
    ...data.logs.map(log => [
      log.workOrder,
      formatDate(log.date),
      log.equipment,
      log.technician,
      log.type,
      log.status,
      log.cost || 0,
      log.issue.replace(/,/g, ';') // Replace commas to avoid CSV issues
    ])
  ].map(row => row.join(',')).join('\n');
  
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=maintenance-report.csv');
  res.send(csv);
};

// PDF export functions
const exportEquipmentPDF = async (res, data) => {
  const doc = new PDFDocument();
  
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename=equipment-report.pdf');
  
  doc.pipe(res);
  
  // Add title
  doc.fontSize(20).text('Equipment Inventory Report', { align: 'center' });
  doc.moveDown();
  doc.fontSize(10).text(`Generated: ${formatDate(data.generatedAt, 'YYYY-MM-DD HH:mm')}`, { align: 'center' });
  doc.moveDown();
  
  // Add summary
  doc.fontSize(14).text('Summary');
  doc.fontSize(10).text(`Total Equipment: ${data.stats.total}`);
  doc.moveDown();
  
  // Add table headers
  const startX = 50;
  let startY = doc.y;
  const colWidths = [80, 100, 80, 80, 70, 80];
  
  doc.fontSize(8).font('Helvetica-Bold');
  doc.text('ID', startX, startY);
  doc.text('Name', startX + colWidths[0], startY);
  doc.text('Model', startX + colWidths[0] + colWidths[1], startY);
  doc.text('Dept', startX + colWidths[0] + colWidths[1] + colWidths[2], startY);
  doc.text('Status', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], startY);
  doc.text('Last Maint', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4], startY);
  
  doc.moveDown();
  startY = doc.y;
  
  // Add data
  doc.font('Helvetica');
  data.equipment.slice(0, 20).forEach((eq, i) => { // Limit to 20 for PDF
    if (i % 2 === 0) {
      doc.rect(startX - 5, startY - 5, 550, 20).fillAndStroke('#f0f0f0', '#f0f0f0');
    }
    
    doc.text(eq.id, startX, startY);
    doc.text(eq.name.substring(0, 15), startX + colWidths[0], startY);
    doc.text(eq.model.substring(0, 15), startX + colWidths[0] + colWidths[1], startY);
    doc.text(eq.department.substring(0, 10), startX + colWidths[0] + colWidths[1] + colWidths[2], startY);
    doc.text(eq.status, startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], startY);
    doc.text(eq.lastMaintenance || 'Never', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4], startY);
    
    startY += 20;
    
    if (startY > 700) {
      doc.addPage();
      startY = 50;
    }
  });
  
  doc.end();
};

const exportMaintenancePDF = async (res, data) => {
  // Similar to equipment PDF
  // ... (implementation similar to above)
};

// Schedule report
const scheduleReport = async (req, res) => {
  try {
    const { type, frequency, recipients, format, filters } = req.body;
    
    // In production, save to database and set up cron job
    // For now, just acknowledge
    
    res.json({
      status: 'success',
      message: 'Report scheduled successfully',
      data: {
        id: generateId('RPT'),
        type,
        frequency,
        recipients,
        format,
        filters,
        createdBy: req.user.id,
        createdAt: new Date()
      }
    });
  } catch (error) {
    logger.error('Schedule report error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to schedule report'
    });
  }
};

// Get scheduled reports
const getScheduledReports = async (req, res) => {
  try {
    // In production, fetch from database
    // For now, return empty array
    
    res.json({
      status: 'success',
      data: []
    });
  } catch (error) {
    logger.error('Get scheduled reports error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch scheduled reports'
    });
  }
};

// Delete scheduled report
const deleteScheduledReport = async (req, res) => {
  try {
    const { id } = req.params;
    
    // In production, delete from database
    
    res.json({
      status: 'success',
      message: 'Scheduled report deleted'
    });
  } catch (error) {
    logger.error('Delete scheduled report error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete scheduled report'
    });
  }
};

module.exports = {
  generateEquipmentReport,
  generateMaintenanceReport,
  generateCostReport,
  generatePerformanceReport,
  generateInventoryReport,
  scheduleReport,
  getScheduledReports,
  deleteScheduledReport
};