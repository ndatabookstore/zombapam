const nodemailer = require('nodemailer');
const handlebars = require('handlebars');
const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

// Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: process.env.SMTP_PORT === '465',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  },
  tls: {
    rejectUnauthorized: process.env.NODE_ENV === 'production'
  }
});

// Verify connection
transporter.verify((error, success) => {
  if (error) {
    logger.error('SMTP connection error:', error);
  } else {
    logger.info('SMTP server is ready to send emails');
  }
});

// Load and compile template
const loadTemplate = async (templateName, data) => {
  try {
    const templatePath = path.join(__dirname, '../templates/emails', `${templateName}.html`);
    const templateContent = await fs.readFile(templatePath, 'utf-8');
    const template = handlebars.compile(templateContent);
    return template(data);
  } catch (error) {
    logger.error('Template loading error:', error);
    // Fallback to plain text
    return `
      <h1>${data.title || 'PAM Zomba Notification'}</h1>
      <p>${data.message || 'This is an automated message from PAM Zomba Central Hospital.'}</p>
    `;
  }
};

// Send email
const sendEmail = async ({ to, subject, template, data, attachments = [] }) => {
  try {
    const html = await loadTemplate(template, data);
    
    const mailOptions = {
      from: `"PAM Zomba Central Hospital" <${process.env.EMAIL_FROM}>`,
      to,
      subject,
      html,
      attachments
    };
    
    const info = await transporter.sendMail(mailOptions);
    
    logger.info(`Email sent: ${info.messageId} to ${to}`);
    
    return info;
  } catch (error) {
    logger.error('Email sending error:', error);
    throw new Error('Failed to send email');
  }
};

// Send welcome email
const sendWelcomeEmail = async (user) => {
  const data = {
    name: user.firstName,
    email: user.email,
    loginUrl: `${process.env.CLIENT_URL}/login`,
    supportEmail: process.env.SUPPORT_EMAIL
  };
  
  return sendEmail({
    to: user.email,
    subject: 'Welcome to PAM Zomba Central Hospital',
    template: 'welcome',
    data
  });
};

// Send password reset email
const sendPasswordResetEmail = async (user, resetToken) => {
  const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;
  
  const data = {
    name: user.firstName,
    resetUrl,
    expiresIn: '1 hour',
    supportEmail: process.env.SUPPORT_EMAIL
  };
  
  return sendEmail({
    to: user.email,
    subject: 'Password Reset Request',
    template: 'password-reset',
    data
  });
};

// Send work order notification
const sendWorkOrderNotification = async (workOrder, type) => {
  const templates = {
    assigned: 'work-order-assigned',
    updated: 'work-order-updated',
    completed: 'work-order-completed'
  };
  
  const subjects = {
    assigned: 'New Work Order Assigned',
    updated: 'Work Order Updated',
    completed: 'Work Order Completed'
  };
  
  // Get technician email
  const technician = await User.findByPk(workOrder.technicianId);
  if (!technician) return;
  
  const data = {
    name: technician.firstName,
    workOrderNumber: workOrder.workOrderNumber,
    equipmentName: workOrder.equipment?.name || 'Unknown',
    issue: workOrder.issue,
    priority: workOrder.priority,
    dueDate: workOrder.nextMaintenanceDate,
    url: `${process.env.CLIENT_URL}/maintenance/${workOrder.id}`,
    supportEmail: process.env.SUPPORT_EMAIL
  };
  
  return sendEmail({
    to: technician.email,
    subject: subjects[type],
    template: templates[type],
    data
  });
};

// Send maintenance due notification
const sendMaintenanceDueEmail = async (equipment, daysUntil) => {
  // Get all technicians
  const technicians = await User.findAll({
    where: { role: ['technician', 'senior'] }
  });
  
  const data = {
    equipmentName: equipment.name,
    equipmentId: equipment.equipmentId,
    department: equipment.department,
    daysUntil: Math.abs(daysUntil),
    isOverdue: daysUntil < 0,
    dueDate: equipment.nextMaintenanceDate,
    url: `${process.env.CLIENT_URL}/equipment/${equipment.id}`,
    supportEmail: process.env.SUPPORT_EMAIL
  };
  
  const subject = daysUntil < 0 
    ? '⚠️ MAINTENANCE OVERDUE'
    : `Maintenance Due in ${daysUntil} Days`;
  
  const promises = technicians.map(tech => 
    sendEmail({
      to: tech.email,
      subject,
      template: daysUntil < 0 ? 'maintenance-overdue' : 'maintenance-due',
      data
    }).catch(err => logger.error(`Failed to send to ${tech.email}:`, err))
  );
  
  await Promise.all(promises);
};

// Send monthly report
const sendMonthlyReport = async (admin, reportData) => {
  const data = {
    name: admin.firstName,
    month: reportData.month,
    year: reportData.year,
    stats: reportData.stats,
    url: `${process.env.CLIENT_URL}/reports/monthly/${reportData.id}`,
    supportEmail: process.env.SUPPORT_EMAIL
  };
  
  // Generate PDF report
  const pdfBuffer = await generatePDF(reportData);
  
  return sendEmail({
    to: admin.email,
    subject: `Monthly Report - ${reportData.month} ${reportData.year}`,
    template: 'monthly-report',
    data,
    attachments: [
      {
        filename: `monthly-report-${reportData.month}-${reportData.year}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf'
      }
    ]
  });
};

// Email templates (simplified - in production, these would be HTML files)
const templates = {
  welcome: `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #2c3e50; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f9f9f9; }
        .button { display: inline-block; padding: 10px 20px; background: #3498db; color: white; text-decoration: none; border-radius: 5px; }
        .footer { margin-top: 20px; text-align: center; color: #7f8c8d; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Welcome to PAM Zomba!</h1>
        </div>
        <div class="content">
          <p>Hello {{name}},</p>
          <p>Your account has been created successfully. You can now access the Physical Asset Management system at Zomba Central Hospital.</p>
          <p>Your login email is: <strong>{{email}}</strong></p>
          <p>To get started, please log in using the button below:</p>
          <p style="text-align: center;">
            <a href="{{loginUrl}}" class="button">Login to PAM</a>
          </p>
          <p>If you have any questions, please contact the IT department at {{supportEmail}}.</p>
        </div>
        <div class="footer">
          <p>This is an automated message, please do not reply to this email.</p>
          <p>&copy; {{year}} Zomba Central Hospital. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `,
  'password-reset': `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #e74c3c; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f9f9f9; }
        .button { display: inline-block; padding: 10px 20px; background: #e74c3c; color: white; text-decoration: none; border-radius: 5px; }
        .warning { background: #fff3cd; border: 1px solid #ffeeba; color: #856404; padding: 10px; border-radius: 5px; margin: 20px 0; }
        .footer { margin-top: 20px; text-align: center; color: #7f8c8d; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Password Reset Request</h1>
        </div>
        <div class="content">
          <p>Hello {{name}},</p>
          <p>We received a request to reset your password for your PAM account.</p>
          <p>Click the button below to reset your password:</p>
          <p style="text-align: center;">
            <a href="{{resetUrl}}" class="button">Reset Password</a>
          </p>
          <div class="warning">
            <p><strong>Important:</strong> This link will expire in {{expiresIn}}. If you didn't request a password reset, please ignore this email.</p>
          </div>
          <p>If the button doesn't work, copy and paste this link into your browser:</p>
          <p style="word-break: break-all;">{{resetUrl}}</p>
        </div>
        <div class="footer">
          <p>This is an automated message, please do not reply to this email.</p>
          <p>&copy; {{year}} Zomba Central Hospital. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendWorkOrderNotification,
  sendMaintenanceDueEmail,
  sendMonthlyReport
};